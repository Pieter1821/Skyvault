from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.aircraft import Aircraft
from models.flight import Flight
from models.position import PositionSnapshot
from opensky.metadata import (
    airline_from_callsign,
    aircraft_family,
    aircraft_rarity,
    build_aircraft_description,
    category_label,
    position_source_label,
)
from services.settings_service import get_or_create_settings


async def get_history_for_date(session: AsyncSession, target_date: date) -> list[dict]:
    flights_result = await session.execute(
        select(Flight, Aircraft)
        .join(Aircraft, Aircraft.icao24 == Flight.icao24)
        .where(Flight.flight_date == target_date)
        .order_by(Flight.first_seen.asc())
    )
    flights = flights_result.all()

    if flights:
        return [
            {
                "icao24": flight.icao24,
                "callsign": flight.callsign or aircraft.callsign_last,
                "origin_country": aircraft.origin_country,
                "first_seen": flight.first_seen.isoformat(),
                "last_seen": flight.last_seen.isoformat(),
                "dep_icao": flight.dep_icao,
                "arr_icao": flight.arr_icao,
                "max_altitude_m": None,
            }
            for flight, aircraft in flights
        ]

    start = datetime.combine(target_date, time.min, tzinfo=UTC)
    end = datetime.combine(target_date, time.max, tzinfo=UTC)

    subq = (
        select(
            PositionSnapshot.icao24,
            func.min(PositionSnapshot.observed_at).label("first_seen"),
            func.max(PositionSnapshot.observed_at).label("last_seen"),
            func.max(PositionSnapshot.baro_altitude_m).label("max_altitude_m"),
        )
        .where(PositionSnapshot.observed_at >= start, PositionSnapshot.observed_at <= end)
        .group_by(PositionSnapshot.icao24)
        .subquery()
    )

    result = await session.execute(
        select(
            subq.c.icao24,
            subq.c.first_seen,
            subq.c.last_seen,
            subq.c.max_altitude_m,
            Aircraft,
        )
        .join(Aircraft, Aircraft.icao24 == subq.c.icao24)
        .order_by(subq.c.first_seen.asc())
    )

    return [
        {
            "icao24": icao24,
            "callsign": aircraft.callsign_last,
            "origin_country": aircraft.origin_country,
            "first_seen": first_seen.isoformat(),
            "last_seen": last_seen.isoformat(),
            "dep_icao": None,
            "arr_icao": None,
            "max_altitude_m": max_altitude_m,
        }
        for icao24, first_seen, last_seen, max_altitude_m, aircraft in result.all()
    ]


async def get_flight_track(session: AsyncSession, icao24: str, target_date: date | None = None) -> list[dict]:
    query = select(PositionSnapshot).where(PositionSnapshot.icao24 == icao24.lower())
    if target_date:
        start = datetime.combine(target_date, time.min, tzinfo=UTC)
        end = datetime.combine(target_date, time.max, tzinfo=UTC)
        query = query.where(PositionSnapshot.observed_at >= start, PositionSnapshot.observed_at <= end)
    query = query.order_by(PositionSnapshot.observed_at.asc()).limit(5000)
    result = await session.execute(query)
    snapshots = result.scalars().all()
    return [
        {
            "observed_at": snap.observed_at.isoformat(),
            "lat": snap.lat,
            "lon": snap.lon,
            "baro_altitude_m": snap.baro_altitude_m,
            "velocity_m_s": snap.velocity_m_s,
            "true_track_deg": snap.true_track_deg,
            "on_ground": snap.on_ground,
        }
        for snap in snapshots
        if snap.lat is not None and snap.lon is not None
    ]


async def get_live_aircraft(session: AsyncSession) -> list[dict]:
    user_settings = await get_or_create_settings(session)
    fresh_cutoff = datetime.now(UTC) - timedelta(minutes=30)

    subq = (
        select(
            PositionSnapshot.icao24,
            func.max(PositionSnapshot.observed_at).label("max_observed_at"),
        )
        .group_by(PositionSnapshot.icao24)
        .subquery()
    )

    result = await session.execute(
        select(PositionSnapshot, Aircraft)
        .join(
            subq,
            (PositionSnapshot.icao24 == subq.c.icao24)
            & (PositionSnapshot.observed_at == subq.c.max_observed_at),
        )
        .join(Aircraft, Aircraft.icao24 == PositionSnapshot.icao24)
        .where(
            PositionSnapshot.lat.is_not(None),
            PositionSnapshot.lon.is_not(None),
            PositionSnapshot.lat >= user_settings.bbox_lamin,
            PositionSnapshot.lat <= user_settings.bbox_lamax,
            PositionSnapshot.lon >= user_settings.bbox_lomin,
            PositionSnapshot.lon <= user_settings.bbox_lomax,
            PositionSnapshot.observed_at >= fresh_cutoff,
        )
        .order_by(Aircraft.callsign_last.asc().nulls_last())
    )

    rows = result.all()
    items: list[dict] = []
    for snap, aircraft in rows:
        callsign = (aircraft.callsign_last or "").strip() or None
        airline_code, airline_name = airline_from_callsign(callsign)
        family = aircraft.aircraft_family or aircraft_family(aircraft.category, aircraft.type_code)
        items.append(
            {
                "icao24": snap.icao24,
                "callsign": callsign,
                "airline_code": airline_code,
                "airline_name": airline_name,
                "origin_country": aircraft.origin_country,
                "lat": snap.lat,
                "lon": snap.lon,
                "baro_altitude_m": snap.baro_altitude_m,
                "geo_altitude_m": snap.geo_altitude_m,
                "velocity_m_s": snap.velocity_m_s,
                "vertical_rate_m_s": snap.vertical_rate_m_s,
                "true_track_deg": snap.true_track_deg,
                "heading_label": _format_heading(snap.true_track_deg),
                "on_ground": snap.on_ground,
                "squawk": snap.squawk,
                "observed_at": snap.observed_at.isoformat(),
                "category": aircraft.category,
                "category_label": category_label(aircraft.category),
                "manufacturer": aircraft.manufacturer,
                "model": aircraft.model,
                "type_code": aircraft.type_code,
                "aircraft_description": aircraft.aircraft_description
                or build_aircraft_description(
                    manufacturer=aircraft.manufacturer,
                    model=aircraft.model,
                    type_code=aircraft.type_code,
                    category=aircraft.category,
                )
                or category_label(aircraft.category),
                "aircraft_family": family,
                "position_source": snap.position_source,
                "position_source_label": position_source_label(snap.position_source),
                "_type_code_key": (aircraft.type_code or "").strip().upper() or None,
            }
        )

    type_counts: dict[str, int] = {}
    for item in items:
        key = item.get("_type_code_key")
        if key:
            type_counts[key] = type_counts.get(key, 0) + 1

    for item in items:
        key = item.get("_type_code_key")
        is_rare, rarity_label = aircraft_rarity(
            category=item["category"],
            type_code=key,
            aircraft_family=item["aircraft_family"],
            type_code_count=type_counts.get(key, 1) if key else 1,
            manufacturer=item.get("manufacturer"),
            model=item.get("model"),
            aircraft_description=item.get("aircraft_description"),
        )
        item["is_rare"] = is_rare
        item["rarity_label"] = rarity_label
        del item["_type_code_key"]

    return items


def _format_heading(degrees: float | None) -> str | None:
    if degrees is None:
        return None
    directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    index = int((degrees + 22.5) // 45) % 8
    return f"{round(degrees)}° {directions[index]}"
