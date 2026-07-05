from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.aircraft import Aircraft
from models.airport import Airport
from models.flight import Flight
from models.position import PositionSnapshot
from opensky.client import OpenSkyClient
from opensky.metadata import (
    airline_from_callsign,
    build_aircraft_description,
    category_label,
    position_source_label,
)
from services.enrich_aircraft import enrich_aircraft_metadata
from services.location_commentary import build_location_context
from services.settings_service import get_or_create_settings


def _state_field(state: list, index: int):
    return state[index] if len(state) > index else None


def _format_heading(degrees: float | None) -> str | None:
    if degrees is None:
        return None
    directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    index = int((degrees + 22.5) // 45) % 8
    return f"{round(degrees)}° {directions[index]}"


async def get_aircraft_details(
    session: AsyncSession,
    client: OpenSkyClient,
    icao24: str,
    *,
    fetch_opensky: bool = True,
) -> dict | None:
    icao24 = icao24.lower()
    aircraft = await session.get(Aircraft, icao24)

    if aircraft and fetch_opensky:
        aircraft = await enrich_aircraft_metadata(session, client, aircraft)
        await session.commit()

    snap_result = await session.execute(
        select(PositionSnapshot)
        .where(PositionSnapshot.icao24 == icao24)
        .order_by(PositionSnapshot.observed_at.desc())
        .limit(1)
    )
    snapshot = snap_result.scalar_one_or_none()

    flight_result = await session.execute(
        select(Flight)
        .where(Flight.icao24 == icao24)
        .order_by(Flight.flight_date.desc())
        .limit(1)
    )
    latest_flight = flight_result.scalar_one_or_none()

    callsign = (aircraft.callsign_last if aircraft else None) or (
        latest_flight.callsign if latest_flight else None
    )
    airline_code, airline_name = airline_from_callsign(callsign)
    category = aircraft.category if aircraft else None

    details: dict = {
        "icao24": icao24,
        "callsign": callsign,
        "airline_code": airline_code,
        "airline_name": airline_name,
        "origin_country": aircraft.origin_country if aircraft else None,
        "category": category,
        "category_label": category_label(category),
        "manufacturer": aircraft.manufacturer if aircraft else None,
        "model": aircraft.model if aircraft else None,
        "type_code": aircraft.type_code if aircraft else None,
        "aircraft_description": (
            aircraft.aircraft_description
            if aircraft
            else build_aircraft_description(manufacturer=None, model=None, type_code=None, category=category)
        ),
        "aircraft_family": aircraft.aircraft_family if aircraft else None,
        "lat": snapshot.lat if snapshot else None,
        "lon": snapshot.lon if snapshot else None,
        "baro_altitude_m": snapshot.baro_altitude_m if snapshot else None,
        "geo_altitude_m": snapshot.geo_altitude_m if snapshot else None,
        "velocity_m_s": snapshot.velocity_m_s if snapshot else None,
        "vertical_rate_m_s": snapshot.vertical_rate_m_s if snapshot else None,
        "true_track_deg": snapshot.true_track_deg if snapshot else None,
        "heading_label": _format_heading(snapshot.true_track_deg if snapshot else None),
        "on_ground": snapshot.on_ground if snapshot else None,
        "squawk": snapshot.squawk if snapshot else None,
        "position_source": snapshot.position_source if snapshot else None,
        "position_source_label": position_source_label(snapshot.position_source if snapshot else None),
        "observed_at": snapshot.observed_at.isoformat() if snapshot else None,
        "dep_icao": latest_flight.dep_icao if latest_flight else None,
        "arr_icao": latest_flight.arr_icao if latest_flight else None,
        "opensky_track": None,
        "opensky_flights": [],
        "opensky_live_state": None,
    }

    if fetch_opensky:
        try:
            track = await client.get_track(session, icao24=icao24, time=0)
            if track:
                details["opensky_track"] = {
                    "callsign": track.get("callsign"),
                    "start_time": track.get("startTime"),
                    "end_time": track.get("endTime"),
                    "waypoint_count": len(track.get("path") or []),
                }
        except Exception:  # noqa: BLE001
            pass

        try:
            now = int(datetime.now(UTC).timestamp())
            begin = now - 48 * 3600
            flights = await client.get_flights_for_aircraft(session, icao24=icao24, begin=begin, end=now)
            details["opensky_flights"] = [
                {
                    "callsign": item.get("callsign"),
                    "first_seen": item.get("firstSeen"),
                    "last_seen": item.get("lastSeen"),
                    "departure_airport": item.get("estDepartureAirport"),
                    "arrival_airport": item.get("estArrivalAirport"),
                }
                for item in flights[:5]
            ]
            if flights and not details["dep_icao"]:
                latest = flights[-1]
                details["dep_icao"] = latest.get("estDepartureAirport")
                details["arr_icao"] = latest.get("estArrivalAirport")
        except Exception:  # noqa: BLE001
            pass

        try:
            live = await client.get_states_for_aircraft(session, icao24=icao24)
            if live and live.get("state"):
                state = live["state"]
                details["opensky_live_state"] = {
                    "time": live.get("time"),
                    "callsign": _state_field(state, 1),
                    "origin_country": _state_field(state, 2),
                    "baro_altitude_m": _state_field(state, 7),
                    "geo_altitude_m": _state_field(state, 13),
                    "velocity_m_s": _state_field(state, 9),
                    "vertical_rate_m_s": _state_field(state, 11),
                    "true_track_deg": _state_field(state, 10),
                    "squawk": _state_field(state, 14),
                    "category": _state_field(state, 17),
                    "category_label": category_label(_state_field(state, 17)),
                }
                if not details["geo_altitude_m"]:
                    details["geo_altitude_m"] = _state_field(state, 13)
                if not details["vertical_rate_m_s"]:
                    details["vertical_rate_m_s"] = _state_field(state, 11)
                if details["category"] is None:
                    details["category"] = _state_field(state, 17)
                    details["category_label"] = category_label(details["category"])
        except Exception:  # noqa: BLE001
            pass

    if details["lat"] is not None and details["lon"] is not None:
        user_settings = await get_or_create_settings(session)
        airport_rows = await session.execute(select(Airport))
        airports = list(airport_rows.scalars().all())
        location = await build_location_context(
            lat=details["lat"],
            lon=details["lon"],
            on_ground=details["on_ground"],
            baro_altitude_m=details["baro_altitude_m"],
            vertical_rate_m_s=details["vertical_rate_m_s"],
            velocity_m_s=details["velocity_m_s"],
            heading_label=details["heading_label"],
            callsign=details["callsign"],
            airline_name=details["airline_name"],
            aircraft_description=details["aircraft_description"],
            home_lat=user_settings.home_lat,
            home_lon=user_settings.home_lon,
            airports=airports,
        )
        details.update(location)

    return details
