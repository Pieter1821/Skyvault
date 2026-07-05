from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from models.airport import Airport
from models.flight import Flight
from models.ingestion import IngestionJob
from opensky.client import OpenSkyClient


DEFAULT_AIRPORTS = [
    ("EHAM", "Amsterdam Schiphol", 52.3086, 4.7639),
    ("EHRD", "Rotterdam The Hague", 51.9569, 4.4372),
    ("EBBR", "Brussels", 50.9014, 4.4844),
    ("EHEH", "Eindhoven", 51.4501, 5.3744),
    ("EHGG", "Groningen", 53.1197, 6.5794),
    ("FAOR", "OR Tambo International (Johannesburg)", -26.1337, 28.2424),
    ("FALA", "Lanseria International", -25.9385, 27.9261),
    ("FACT", "Cape Town International", -33.9648, 18.6017),
    ("FALE", "King Shaka International (Durban)", -29.6144, 31.1197),
]


async def seed_airports(session: AsyncSession) -> None:
    for icao, name, lat, lon in DEFAULT_AIRPORTS:
        if await session.get(Airport, icao) is None:
            session.add(Airport(icao=icao, name=name, lat=lat, lon=lon))
    await session.commit()


async def ingest_airport_flights(session: AsyncSession, client: OpenSkyClient) -> int:
    settings = get_settings()
    await seed_airports(session)

    end = datetime.now(UTC)
    begin = end - timedelta(days=1)
    begin_ts = int(begin.timestamp())
    end_ts = int(end.timestamp())

    job = IngestionJob(job_type="airport_flights", status="running")
    session.add(job)
    await session.commit()

    total = 0
    for airport in settings.watch_airport_list:
        try:
            arrivals = await client.get_flights_arrival(
                session, airport=airport, begin=begin_ts, end=end_ts
            )
            departures = await client.get_flights_departure(
                session, airport=airport, begin=begin_ts, end=end_ts
            )
        except Exception as exc:  # noqa: BLE001
            job.status = "partial"
            job.message = f"{airport}: {exc}"[:500]
            continue

        for item in [*arrivals, *departures]:
            icao24 = str(item.get("icao24", "")).lower()
            if not icao24:
                continue

            from models.aircraft import Aircraft

            aircraft = await session.get(Aircraft, icao24)
            if aircraft is None:
                session.add(
                    Aircraft(
                        icao24=icao24,
                        callsign_last=(item.get("callsign") or "").strip() or None,
                    )
                )

            first_seen = datetime.fromtimestamp(item.get("firstSeen", begin_ts), tz=UTC)
            last_seen = datetime.fromtimestamp(item.get("lastSeen", end_ts), tz=UTC)
            flight_date = first_seen.date()

            existing = await session.execute(
                select(Flight).where(
                    Flight.icao24 == icao24,
                    Flight.flight_date == flight_date,
                    Flight.dep_icao == item.get("estDepartureAirport"),
                    Flight.arr_icao == item.get("estArrivalAirport"),
                )
            )
            if existing.scalar_one_or_none():
                continue

            session.add(
                Flight(
                    icao24=icao24,
                    callsign=(item.get("callsign") or "").strip() or None,
                    dep_icao=item.get("estDepartureAirport"),
                    arr_icao=item.get("estArrivalAirport"),
                    first_seen=first_seen,
                    last_seen=last_seen,
                    flight_date=flight_date,
                    metadata_json={"source": "opensky_airport", "airport": airport},
                )
            )
            total += 1

    await session.commit()
    job.status = "success"
    job.message = f"Imported {total} flights"
    job.finished_at = datetime.now(UTC)
    await session.commit()
    return total
