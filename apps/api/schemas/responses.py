from datetime import datetime

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    db: str
    last_poll_at: datetime | None
    opensky_configured: bool


class AircraftLive(BaseModel):
    icao24: str
    callsign: str | None
    airline_code: str | None = None
    airline_name: str | None = None
    origin_country: str | None
    lat: float
    lon: float
    baro_altitude_m: float | None
    geo_altitude_m: float | None = None
    velocity_m_s: float | None
    vertical_rate_m_s: float | None = None
    true_track_deg: float | None
    heading_label: str | None = None
    on_ground: bool
    squawk: str | None
    observed_at: str
    category: int | None = None
    category_label: str | None = None
    manufacturer: str | None = None
    model: str | None = None
    type_code: str | None = None
    aircraft_description: str | None = None
    aircraft_family: str | None = None
    is_rare: bool = False
    rarity_label: str | None = None
    position_source: int | None = None
    position_source_label: str | None = None


class OpenSkyTrackSummary(BaseModel):
    callsign: str | None = None
    start_time: int | None = None
    end_time: int | None = None
    waypoint_count: int = 0


class OpenSkyFlightSummary(BaseModel):
    callsign: str | None = None
    first_seen: int | None = None
    last_seen: int | None = None
    departure_airport: str | None = None
    arrival_airport: str | None = None


class OpenSkyLiveState(BaseModel):
    time: int | None = None
    callsign: str | None = None
    origin_country: str | None = None
    baro_altitude_m: float | None = None
    geo_altitude_m: float | None = None
    velocity_m_s: float | None = None
    vertical_rate_m_s: float | None = None
    true_track_deg: float | None = None
    squawk: str | None = None
    category: int | None = None
    category_label: str | None = None


class AircraftDetailsResponse(BaseModel):
    icao24: str
    callsign: str | None
    airline_code: str | None = None
    airline_name: str | None = None
    origin_country: str | None
    category: int | None = None
    category_label: str | None = None
    manufacturer: str | None = None
    model: str | None = None
    type_code: str | None = None
    aircraft_description: str | None = None
    aircraft_family: str | None = None
    lat: float | None
    lon: float | None
    baro_altitude_m: float | None
    geo_altitude_m: float | None = None
    velocity_m_s: float | None
    vertical_rate_m_s: float | None = None
    true_track_deg: float | None = None
    heading_label: str | None = None
    on_ground: bool | None
    squawk: str | None
    position_source: int | None = None
    position_source_label: str | None = None
    observed_at: str | None
    dep_icao: str | None = None
    arr_icao: str | None = None
    location_place: str | None = None
    location_commentary: str | None = None
    nearest_airport_icao: str | None = None
    nearest_airport_name: str | None = None
    nearest_airport_km: float | None = None
    distance_from_home_km: float | None = None
    direction_from_home: str | None = None
    maps_url: str | None = None
    opensky_track: OpenSkyTrackSummary | None = None
    opensky_flights: list[OpenSkyFlightSummary] = []
    opensky_live_state: OpenSkyLiveState | None = None


class LiveAircraftResponse(BaseModel):
    count: int
    aircraft: list[AircraftLive]
    updated_at: datetime


class HistoryItem(BaseModel):
    icao24: str
    callsign: str | None
    origin_country: str | None
    first_seen: str
    last_seen: str
    dep_icao: str | None
    arr_icao: str | None
    max_altitude_m: float | None = None


class HistoryResponse(BaseModel):
    date: str
    count: int
    flights: list[HistoryItem]


class TrackPoint(BaseModel):
    observed_at: str
    lat: float
    lon: float
    baro_altitude_m: float | None
    velocity_m_s: float | None
    true_track_deg: float | None
    on_ground: bool


class FlightTrackResponse(BaseModel):
    icao24: str
    date: str | None
    points: list[TrackPoint]


class SettingsResponse(BaseModel):
    home_lat: float
    home_lon: float
    bbox_lamin: float
    bbox_lomin: float
    bbox_lamax: float
    bbox_lomax: float
    poll_interval_sec: int


class LocationUpdate(BaseModel):
    home_lat: float = Field(ge=-90, le=90)
    home_lon: float = Field(ge=-180, le=180)


class StatsResponse(BaseModel):
    aircraft_tracked: int
    credits_remaining: dict[str, int | None]
    credits_used_today: dict[str, int]
