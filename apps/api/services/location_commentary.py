import math
from typing import Any

import httpx

from models.airport import Airport

_GEOCODE_CACHE: dict[tuple[float, float], str | None] = {}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius_km = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return radius_km * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def bearing_deg(from_lat: float, from_lon: float, to_lat: float, to_lon: float) -> float:
    phi1, phi2 = math.radians(from_lat), math.radians(to_lat)
    d_lambda = math.radians(to_lon - from_lon)
    y = math.sin(d_lambda) * math.cos(phi2)
    x = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(d_lambda)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def bearing_label(degrees: float) -> str:
    directions = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"]
    index = int((degrees + 22.5) // 45) % 8
    return directions[index]


def find_nearest_airport(
    lat: float,
    lon: float,
    airports: list[Airport],
) -> tuple[dict[str, Any] | None, float | None]:
    nearest: dict[str, Any] | None = None
    nearest_km: float | None = None

    for airport in airports:
        if airport.lat is None or airport.lon is None:
            continue
        distance = haversine_km(lat, lon, airport.lat, airport.lon)
        if nearest_km is None or distance < nearest_km:
            nearest_km = distance
            nearest = {"icao": airport.icao, "name": airport.name or airport.icao, "lat": airport.lat, "lon": airport.lon}

    return nearest, nearest_km


async def reverse_geocode(lat: float, lon: float) -> str | None:
    cache_key = (round(lat, 2), round(lon, 2))
    if cache_key in _GEOCODE_CACHE:
        return _GEOCODE_CACHE[cache_key]

    place: str | None = None
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            response = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lon, "format": "json", "zoom": 11, "addressdetails": 1},
                headers={"User-Agent": "SkyVault/1.0 (personal flight tracker)"},
            )
            if response.status_code == 200:
                data = response.json()
                address = data.get("address") or {}
                parts: list[str] = []
                for key in ("suburb", "town", "city", "municipality", "county", "state", "country"):
                    value = address.get(key)
                    if value and value not in parts:
                        parts.append(str(value))
                place = ", ".join(parts[:3]) if parts else data.get("display_name")
    except Exception:  # noqa: BLE001
        place = None

    _GEOCODE_CACHE[cache_key] = place
    return place


def _movement_phrase(vertical_rate_m_s: float | None) -> str | None:
    if vertical_rate_m_s is None:
        return None
    fpm = vertical_rate_m_s * 196.85
    if fpm > 300:
        return "climbing"
    if fpm < -300:
        return "descending"
    return "level flight"


def _altitude_phrase(baro_altitude_m: float | None) -> str | None:
    if baro_altitude_m is None:
        return None
    feet = int(baro_altitude_m * 3.28084)
    return f"{feet:,} ft"


async def build_location_context(
    *,
    lat: float | None,
    lon: float | None,
    on_ground: bool | None,
    baro_altitude_m: float | None,
    vertical_rate_m_s: float | None,
    velocity_m_s: float | None,
    heading_label: str | None,
    callsign: str | None,
    airline_name: str | None,
    aircraft_description: str | None,
    home_lat: float | None,
    home_lon: float | None,
    airports: list[Airport],
) -> dict[str, Any]:
    if lat is None or lon is None:
        return {
            "location_place": None,
            "location_commentary": None,
            "nearest_airport_icao": None,
            "nearest_airport_name": None,
            "nearest_airport_km": None,
            "distance_from_home_km": None,
            "direction_from_home": None,
            "maps_url": None,
        }

    place_name = await reverse_geocode(lat, lon)
    nearest_airport, nearest_km = find_nearest_airport(lat, lon, airports)

    home_distance_km: float | None = None
    home_direction: str | None = None
    if home_lat is not None and home_lon is not None:
        home_distance_km = haversine_km(home_lat, home_lon, lat, lon)
        home_direction = bearing_label(bearing_deg(home_lat, home_lon, lat, lon))

    movement = _movement_phrase(vertical_rate_m_s)
    altitude = _altitude_phrase(baro_altitude_m)

    who = callsign or "This aircraft"
    if airline_name and aircraft_description:
        who = f"This {airline_name} {aircraft_description.lower()}"
    elif airline_name and callsign:
        who = f"{airline_name} flight {callsign.strip()}"

    sentences: list[str] = []

    if on_ground:
        if nearest_airport and nearest_km is not None and nearest_km < 8:
            sentences.append(
                f"{who} is on the ground at or near {nearest_airport['name']} ({nearest_airport['icao']})."
            )
        elif place_name:
            sentences.append(f"{who} is on the ground near {place_name}.")
        else:
            sentences.append(f"{who} is on the ground in your area.")
    else:
        location_bit = f"over {place_name}" if place_name else "in your area"
        if movement and altitude:
            sentences.append(f"{who} is {movement} {location_bit} at about {altitude}.")
        elif altitude:
            sentences.append(f"{who} is flying {location_bit} at about {altitude}.")
        else:
            sentences.append(f"{who} is flying {location_bit}.")

        if (
            nearest_airport
            and nearest_km is not None
            and nearest_km < 40
            and movement == "descending"
            and baro_altitude_m is not None
            and baro_altitude_m < 4500
        ):
            sentences.append(
                f"It looks like a landing approach toward {nearest_airport['name']} ({nearest_airport['icao']}), "
                f"about {nearest_km:.0f} km away."
            )
        elif nearest_airport and nearest_km is not None and nearest_km < 25:
            sentences.append(
                f"The nearest airport is {nearest_airport['name']} ({nearest_airport['icao']}), "
                f"about {nearest_km:.0f} km away."
            )

        if heading_label and velocity_m_s and velocity_m_s > 40:
            sentences.append(f"It is heading {heading_label.lower()}.")

    if home_distance_km is not None and home_direction:
        if home_distance_km < 1:
            sentences.append("It is very close to your location right now.")
        elif home_distance_km < 15:
            sentences.append(f"It is about {home_distance_km:.0f} km {home_direction} of you — you may be able to see or hear it.")
        else:
            sentences.append(f"It is roughly {home_distance_km:.0f} km {home_direction} of your location.")

    return {
        "location_place": place_name,
        "location_commentary": " ".join(sentences),
        "nearest_airport_icao": nearest_airport["icao"] if nearest_airport else None,
        "nearest_airport_name": nearest_airport["name"] if nearest_airport else None,
        "nearest_airport_km": round(nearest_km, 1) if nearest_km is not None else None,
        "distance_from_home_km": round(home_distance_km, 1) if home_distance_km is not None else None,
        "direction_from_home": home_direction,
        "maps_url": f"https://www.google.com/maps?q={lat:.5f},{lon:.5f}",
    }
