"use client";

import { ApiError, apiErrorFromResponse } from "@/lib/errors";
import { API_ORIGIN } from "@/lib/api-origin";
import { getAccessToken } from "@/lib/supabase/client";

export type LiveAircraft = {
  icao24: string;
  callsign: string | null;
  airline_code: string | null;
  airline_name: string | null;
  origin_country: string | null;
  lat: number;
  lon: number;
  baro_altitude_m: number | null;
  geo_altitude_m: number | null;
  velocity_m_s: number | null;
  vertical_rate_m_s: number | null;
  true_track_deg: number | null;
  heading_label: string | null;
  on_ground: boolean;
  squawk: string | null;
  observed_at: string;
  category: number | null;
  category_label: string | null;
  manufacturer: string | null;
  model: string | null;
  type_code: string | null;
  aircraft_description: string | null;
  aircraft_family: string | null;
  is_rare: boolean;
  rarity_label: string | null;
  position_source: number | null;
  position_source_label: string | null;
};

export type OpenSkyFlightSummary = {
  callsign: string | null;
  first_seen: number | null;
  last_seen: number | null;
  departure_airport: string | null;
  arrival_airport: string | null;
};

export type AircraftDetails = {
  icao24: string;
  callsign: string | null;
  airline_code: string | null;
  airline_name: string | null;
  origin_country: string | null;
  category: number | null;
  category_label: string | null;
  manufacturer: string | null;
  model: string | null;
  type_code: string | null;
  aircraft_description: string | null;
  aircraft_family: string | null;
  lat: number | null;
  lon: number | null;
  baro_altitude_m: number | null;
  geo_altitude_m: number | null;
  velocity_m_s: number | null;
  vertical_rate_m_s: number | null;
  true_track_deg: number | null;
  heading_label: string | null;
  on_ground: boolean | null;
  squawk: string | null;
  position_source: number | null;
  position_source_label: string | null;
  observed_at: string | null;
  dep_icao: string | null;
  arr_icao: string | null;
  location_place: string | null;
  location_commentary: string | null;
  nearest_airport_icao: string | null;
  nearest_airport_name: string | null;
  nearest_airport_km: number | null;
  distance_from_home_km: number | null;
  direction_from_home: string | null;
  maps_url: string | null;
  opensky_track: {
    callsign: string | null;
    start_time: number | null;
    end_time: number | null;
    waypoint_count: number;
  } | null;
  opensky_flights: OpenSkyFlightSummary[];
  opensky_live_state: {
    callsign: string | null;
    origin_country: string | null;
    baro_altitude_m: number | null;
    geo_altitude_m: number | null;
    category_label: string | null;
  } | null;
};

export type LiveAircraftResponse = {
  count: number;
  aircraft: LiveAircraft[];
  updated_at: string;
};

export type HistoryItem = {
  icao24: string;
  callsign: string | null;
  origin_country: string | null;
  first_seen: string;
  last_seen: string;
  dep_icao: string | null;
  arr_icao: string | null;
  max_altitude_m: number | null;
};

export type HistoryResponse = {
  date: string;
  count: number;
  flights: HistoryItem[];
};

export type TrackPoint = {
  observed_at: string;
  lat: number;
  lon: number;
  baro_altitude_m: number | null;
  velocity_m_s: number | null;
  true_track_deg: number | null;
  on_ground: boolean;
};

export type FlightTrackResponse = {
  icao24: string;
  date: string | null;
  points: TrackPoint[];
};

export type HealthResponse = {
  status: string;
  db: string;
  last_poll_at: string | null;
  opensky_configured: boolean;
};

export type StatsResponse = {
  aircraft_tracked: number;
  credits_remaining: Record<string, number | null>;
  credits_used_today: Record<string, number>;
};

export type SettingsResponse = {
  home_lat: number;
  home_lon: number;
  bbox_lamin: number;
  bbox_lomin: number;
  bbox_lamax: number;
  bbox_lomax: number;
  poll_interval_sec: number;
};

async function authHeaders(): Promise<HeadersInit> {
  if (typeof window === "undefined") return {};
  const token = await getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const isServer = typeof window === "undefined";
  const url = isServer ? `${API_ORIGIN}${path}` : path;
  const auth = await authHeaders();

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: {
        ...auth,
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      "Could not connect to SkyVault.",
      0,
      "network_error",
      "Start the API with: cd apps/api && uvicorn main:app --reload --port 8000",
    );
  }

  if (!res.ok) {
    throw await apiErrorFromResponse(res, path);
  }

  return res.json() as Promise<T>;
}

export const api = {
  health: () => fetchJson<HealthResponse>("/api/health"),
  liveAircraft: () => fetchJson<LiveAircraftResponse>("/api/live/aircraft"),
  aircraftDetails: (icao24: string, fetchOpensky = true) =>
    fetchJson<AircraftDetails>(
      `/api/aircraft/${icao24}/details?fetch_opensky=${fetchOpensky ? "true" : "false"}`,
    ),
  history: (date: string) => fetchJson<HistoryResponse>(`/api/history?date=${date}`),
  flightTrack: (icao24: string, date?: string) =>
    fetchJson<FlightTrackResponse>(
      `/api/flights/${icao24}${date ? `?date=${date}` : ""}`,
    ),
  stats: () => fetchJson<StatsResponse>("/api/stats"),
  settings: () => fetchJson<SettingsResponse>("/api/settings"),
  updateLocation: (home_lat: number, home_lon: number) =>
    fetchJson<SettingsResponse>("/api/settings/location", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ home_lat, home_lon }),
    }),
};

export function formatAltitude(meters: number | null | undefined): string {
  if (meters == null) return "—";
  const feet = Math.round(meters * 3.28084);
  return `${feet.toLocaleString()} ft`;
}

export function formatSpeed(ms: number | null | undefined): string {
  if (ms == null) return "—";
  const knots = Math.round(ms * 1.94384);
  return `${knots} kt`;
}

export function formatVerticalRate(ms: number | null | undefined): string {
  if (ms == null) return "—";
  const fpm = Math.round(ms * 196.85);
  if (fpm === 0) return "Level";
  return fpm > 0 ? `+${fpm.toLocaleString()} ft/min` : `${fpm.toLocaleString()} ft/min`;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
