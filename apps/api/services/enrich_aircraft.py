from sqlalchemy.ext.asyncio import AsyncSession

from models.aircraft import Aircraft
from opensky.client import OpenSkyClient
from opensky.metadata import (
    aircraft_family,
    build_aircraft_description,
    category_label,
    manufacturer_from_type_code,
)

ENRICH_LIMIT_PER_POLL = 8


def _pick(payload: dict, *keys: str) -> str | None:
    for key in keys:
        value = payload.get(key)
        if value:
            return str(value).strip()
    return None


def parse_metadata_payload(payload: dict) -> dict:
    manufacturer = _pick(payload, "manufacturerName", "manufacturername", "manufacturer")
    model = _pick(payload, "model")
    type_code = _pick(payload, "typecode", "icaoTypecode", "ICAOtypeCode", "icaoAircraftType")
    category_description = _pick(payload, "categoryDescription", "categorydescription")

    if not manufacturer and type_code:
        manufacturer = manufacturer_from_type_code(type_code)

    category = None
    if category_description:
        lowered = category_description.lower()
        if "rotor" in lowered or "helicopter" in lowered:
            category = 8
        elif "glider" in lowered:
            category = 9

    description = build_aircraft_description(
        manufacturer=manufacturer,
        model=model,
        type_code=type_code,
        category=category,
    )

    family = aircraft_family(category, type_code)

    return {
        "manufacturer": manufacturer,
        "model": model,
        "type_code": type_code,
        "aircraft_description": description,
        "aircraft_family": family,
    }


def apply_metadata_to_aircraft(aircraft: Aircraft, metadata: dict) -> None:
    for key, value in metadata.items():
        if value:
            setattr(aircraft, key, value)

    if not aircraft.aircraft_description:
        aircraft.aircraft_description = build_aircraft_description(
            manufacturer=aircraft.manufacturer,
            model=aircraft.model,
            type_code=aircraft.type_code,
            category=aircraft.category,
        )

    if not aircraft.aircraft_family:
        aircraft.aircraft_family = aircraft_family(aircraft.category, aircraft.type_code)


async def enrich_aircraft_metadata(
    session: AsyncSession,
    client: OpenSkyClient,
    aircraft: Aircraft,
) -> Aircraft:
    if aircraft.aircraft_description and aircraft.manufacturer:
        return aircraft

    try:
        payload = await client.get_aircraft_metadata(session, icao24=aircraft.icao24)
    except Exception:  # noqa: BLE001
        payload = None

    if payload:
        apply_metadata_to_aircraft(aircraft, parse_metadata_payload(payload))
    elif not aircraft.aircraft_description:
        aircraft.aircraft_description = build_aircraft_description(
            manufacturer=aircraft.manufacturer,
            model=aircraft.model,
            type_code=aircraft.type_code,
            category=aircraft.category,
        )
        aircraft.aircraft_family = aircraft_family(aircraft.category, aircraft.type_code)

    if not aircraft.aircraft_description and aircraft.category is not None:
        aircraft.aircraft_description = category_label(aircraft.category)
        aircraft.aircraft_family = aircraft_family(aircraft.category, aircraft.type_code)

    return aircraft
