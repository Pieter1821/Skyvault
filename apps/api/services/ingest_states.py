from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from models.aircraft import Aircraft
from models.flight import Flight
from models.ingestion import IngestionJob
from models.position import PositionSnapshot
from opensky.client import OpenSkyClient
from opensky.metadata import aircraft_family, build_aircraft_description
from services.enrich_aircraft import ENRICH_LIMIT_PER_POLL, enrich_aircraft_metadata
from services.settings_service import get_or_create_settings

LAST_POLL_AT: datetime | None = None


def get_last_poll_at() -> datetime | None:
    return LAST_POLL_AT


async def ingest_states(session: AsyncSession, client: OpenSkyClient) -> int:
    global LAST_POLL_AT
    user_settings = await get_or_create_settings(session)
    job = IngestionJob(job_type="states", status="running")
    session.add(job)
    await session.commit()

    try:
        payload = await client.get_states_all(
            session,
            lamin=user_settings.bbox_lamin,
            lomin=user_settings.bbox_lomin,
            lamax=user_settings.bbox_lamax,
            lomax=user_settings.bbox_lomax,
        )
    except Exception as exc:  # noqa: BLE001
        job.status = "failed"
        job.message = str(exc)[:500]
        job.finished_at = datetime.now(UTC)
        await session.commit()
        raise

    observed_at = datetime.fromtimestamp(payload.get("time", datetime.now(UTC).timestamp()), tz=UTC)
    states = payload.get("states") or []
    count = 0
    enrich_candidates: list[str] = []

    for state in states:
        if not state or len(state) < 12:
            continue
        icao24 = str(state[0]).lower()
        callsign = (state[1] or "").strip() or None
        origin_country = state[2]
        category = state[17] if len(state) > 17 else None

        aircraft = await session.get(Aircraft, icao24)
        if aircraft is None:
            aircraft = Aircraft(icao24=icao24)
            session.add(aircraft)
        aircraft.callsign_last = callsign
        aircraft.origin_country = origin_country
        aircraft.category = category
        if not aircraft.aircraft_description:
            aircraft.aircraft_description = build_aircraft_description(
                manufacturer=aircraft.manufacturer,
                model=aircraft.model,
                type_code=aircraft.type_code,
                category=category,
            )
        if not aircraft.aircraft_family:
            aircraft.aircraft_family = aircraft_family(category, aircraft.type_code)
        if not aircraft.manufacturer and icao24 not in enrich_candidates:
            enrich_candidates.append(icao24)

        lat = state[6]
        lon = state[5]
        if lat is None or lon is None:
            continue

        snapshot = PositionSnapshot(
            icao24=icao24,
            observed_at=observed_at,
            lat=lat,
            lon=lon,
            baro_altitude_m=state[7],
            velocity_m_s=state[9],
            true_track_deg=state[10],
            on_ground=bool(state[8]),
            squawk=state[14] if len(state) > 14 else None,
            geo_altitude_m=state[13] if len(state) > 13 else None,
            vertical_rate_m_s=state[11] if len(state) > 11 else None,
            position_source=state[16] if len(state) > 16 else None,
        )
        session.add(snapshot)
        count += 1

    enriched = 0
    for icao24 in enrich_candidates:
        if enriched >= ENRICH_LIMIT_PER_POLL:
            break
        aircraft = await session.get(Aircraft, icao24)
        if aircraft is None or aircraft.manufacturer:
            continue
        await enrich_aircraft_metadata(session, client, aircraft)
        enriched += 1

    await session.commit()
    LAST_POLL_AT = datetime.now(UTC)
    job.status = "success"
    job.message = f"Stored {count} snapshots"
    job.finished_at = LAST_POLL_AT
    await session.commit()
    return count


async def aggregate_flights_for_date(session: AsyncSession, target_date: datetime.date) -> int:
    start = datetime.combine(target_date, datetime.min.time(), tzinfo=UTC)
    end = start + timedelta(days=1)

    query = text(
        """
        SELECT
            ps.icao24,
            MIN(ps.observed_at) AS first_seen,
            MAX(ps.observed_at) AS last_seen,
            MAX(a.callsign_last) AS callsign
        FROM position_snapshots ps
        JOIN aircraft a ON a.icao24 = ps.icao24
        WHERE ps.observed_at >= :start AND ps.observed_at < :end
        GROUP BY ps.icao24
        """
    )
    result = await session.execute(query, {"start": start, "end": end})
    rows = result.mappings().all()
    created = 0

    for row in rows:
        existing = await session.execute(
            select(Flight).where(Flight.flight_date == target_date, Flight.icao24 == row["icao24"])
        )
        if existing.scalar_one_or_none():
            continue
        session.add(
            Flight(
                icao24=row["icao24"],
                callsign=row["callsign"],
                first_seen=row["first_seen"],
                last_seen=row["last_seen"],
                flight_date=target_date,
                metadata_json={"source": "snapshot_aggregate"},
            )
        )
        created += 1

    await session.commit()
    return created


async def prune_old_snapshots(session: AsyncSession) -> int:
    settings = get_settings()
    cutoff = datetime.now(UTC) - timedelta(days=settings.snapshot_retention_days)
    result = await session.execute(delete(PositionSnapshot).where(PositionSnapshot.observed_at < cutoff))
    await session.commit()
    return result.rowcount or 0


async def get_aircraft_count(session: AsyncSession) -> int:
    result = await session.execute(select(func.count()).select_from(Aircraft))
    return int(result.scalar_one())
