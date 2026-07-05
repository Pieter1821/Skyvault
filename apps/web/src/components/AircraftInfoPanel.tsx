"use client";

import { ErrorBanner } from "@/components/ErrorBanner";
import { LocationCommentary } from "@/components/LocationCommentary";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, formatAltitude, formatSpeed, formatVerticalRate, type AircraftDetails } from "@/lib/api";

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-zinc-400">{label}</dt>
      <dd className="text-right text-white">{value}</dd>
    </div>
  );
}

export function AircraftInfoPanel({
  icao24,
  onClose,
}: {
  icao24: string;
  onClose: () => void;
}) {
  const [details, setDetails] = useState<AircraftDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadDetails = useCallback(() => {
    setLoading(true);
    setError(null);

    api
      .aircraftDetails(icao24)
      .then((data) => setDetails(data))
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, [icao24]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const title = details?.callsign?.trim() || icao24.toUpperCase();
  const latestFlight = details?.opensky_flights?.[0];

  return (
    <div className="glass-card rounded-3xl border border-amber-400/20 p-6 shadow-2xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-white">{title}</p>
          <p className="text-xs text-zinc-400">Plane ID: {icao24.toUpperCase()}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          Close
        </button>
      </div>

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-3 text-sm text-zinc-400">
            <LoadingSpinner size="sm" label="Loading details" />
            Fetching the full dossier…
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex justify-between gap-4">
                <div className="h-4 w-24 animate-pulse rounded-lg bg-white/5" />
                <div className="h-4 w-32 animate-pulse rounded-lg bg-white/5" />
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {error && !loading ? <ErrorBanner error={error} onRetry={loadDetails} className="mt-4" /> : null}

      {details && !error ? (
        <>
          <LocationCommentary
            commentary={details.location_commentary}
            place={details.location_place}
            mapsUrl={details.maps_url}
            nearestAirport={details.nearest_airport_name}
            nearestAirportKm={details.nearest_airport_km}
            distanceFromHomeKm={details.distance_from_home_km}
            directionFromHome={details.direction_from_home}
          />
          <dl className="mt-4 space-y-2 text-sm">
          <DetailRow label="Airline" value={details.airline_name} />
          <DetailRow label="Registered in" value={details.origin_country} />
          <DetailRow label="Aircraft" value={details.aircraft_description || details.category_label} />
          <DetailRow label="Manufacturer" value={details.manufacturer} />
          <DetailRow label="Model" value={details.model} />
          <DetailRow
            label="Status"
            value={details.on_ground == null ? null : details.on_ground ? "On the ground" : "In the air"}
          />
          <DetailRow label="Altitude" value={formatAltitude(details.baro_altitude_m)} />
          <DetailRow label="GPS altitude" value={formatAltitude(details.geo_altitude_m)} />
          <DetailRow label="Speed" value={formatSpeed(details.velocity_m_s)} />
          <DetailRow label="Climb / descent" value={formatVerticalRate(details.vertical_rate_m_s)} />
          <DetailRow label="Heading" value={details.heading_label} />
          <DetailRow label="Squawk" value={details.squawk} />
          <DetailRow label="Data source" value={details.position_source_label} />
          <DetailRow
            label="Route"
            value={
              details.dep_icao || details.arr_icao
                ? `${details.dep_icao ?? "?"} → ${details.arr_icao ?? "?"}`
                : latestFlight?.departure_airport || latestFlight?.arrival_airport
                  ? `${latestFlight.departure_airport ?? "?"} → ${latestFlight.arrival_airport ?? "?"}`
                  : null
            }
          />
          {details.lat != null && details.lon != null ? (
            <DetailRow label="Coordinates" value={`${details.lat.toFixed(4)}°, ${details.lon.toFixed(4)}°`} />
          ) : null}
          {details.opensky_track?.waypoint_count ? (
            <DetailRow
              label="Live track"
              value={`${details.opensky_track.waypoint_count} points from OpenSky`}
            />
          ) : null}
        </dl>
        </>
      ) : null}

      <Link
        href={`/aircraft/${icao24}`}
        className="mt-5 block rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-3 text-center text-sm font-semibold text-slate-950 hover:brightness-110"
      >
        View full flight path
      </Link>
    </div>
  );
}
