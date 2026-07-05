"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LocationCommentary } from "@/components/LocationCommentary";
import { NavBar } from "@/components/NavBar";
import { CalendarSkeleton } from "@/components/ui/Skeleton";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import {
  api,
  formatAltitude,
  formatSpeed,
  formatVerticalRate,
  type AircraftDetails,
  type TrackPoint,
} from "@/lib/api";
import { apiErrorFromResponse } from "@/lib/errors";

export default function AircraftDetailPage({
  params,
}: {
  params: Promise<{ icao24: string }>;
}) {
  const { icao24 } = use(params);
  const [date, setDate] = useState<string | null>(null);
  const [points, setPoints] = useState<TrackPoint[]>([]);
  const [details, setDetails] = useState<AircraftDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [trackError, setTrackError] = useState<unknown>(null);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    setTrackError(null);
    try {
      const query = date ? `?date=${date}` : "";
      const trackRes = await fetch(`/api/flights/${icao24}${query}`, { cache: "no-store" });
      if (!trackRes.ok) {
        setTrackError(await apiErrorFromResponse(trackRes, `/api/flights/${icao24}`));
        setPoints([]);
      } else {
        const trackData = await trackRes.json();
        setPoints(trackData.points ?? []);
      }

      const detailData = await api.aircraftDetails(icao24);
      setDetails(detailData);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [icao24, date]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setDate(new URLSearchParams(window.location.search).get("date"));
    }
  }, []);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const maxAltitude = points.reduce((max, point) => Math.max(max, point.baro_altitude_m ?? 0), 0);
  const title = details?.callsign?.trim() || icao24.toUpperCase();
  const recentPoints = [...points].reverse().slice(0, 50);

  return (
    <div className="page-shell text-white">
      <NavBar />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Link href="/" className="inline-flex items-center gap-1 text-sm font-medium text-amber-200 hover:text-amber-100">
          ← Back to live view
        </Link>

        {loading && !details ? (
          <div className="mt-6 space-y-4">
            <div className="h-10 w-64 max-w-full animate-pulse rounded-2xl bg-white/5" />
            <div className="h-5 w-96 max-w-full animate-pulse rounded-2xl bg-white/5" />
            <div className="flex items-center gap-3 pt-4 text-sm text-zinc-400">
              <LoadingSpinner size="sm" label="Loading aircraft" />
              Pulling up the full dossier on this bird…
            </div>
          </div>
        ) : (
          <>
            <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{title}</h1>
            <p className="mt-2 text-sm leading-7 text-zinc-400 sm:text-base">
              {details?.airline_name ? `${details.airline_name} · ` : ""}
              Plane ID {icao24.toUpperCase()}
              {date ? ` · ${date}` : ""}
            </p>
            <p className="mt-1 max-w-2xl text-sm text-zinc-500">
              Everything we know about this aircraft — where it is now, where it's been, and the full
              flight story. Useful for spotters everywhere.
            </p>
          </>
        )}

        {error ? (
          <section className="mt-6">
            <ErrorBanner error={error} onRetry={loadPage} variant="card" />
          </section>
        ) : null}

        {!error && details ? (
          <section className="mt-6">
            <LocationCommentary
              commentary={details.location_commentary}
              place={details.location_place}
              mapsUrl={details.maps_url}
              nearestAirport={details.nearest_airport_name}
              nearestAirportKm={details.nearest_airport_km}
              distanceFromHomeKm={details.distance_from_home_km}
              directionFromHome={details.direction_from_home}
            />
          </section>
        ) : null}

        {!error ? (
          <>
            <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Aircraft",
                  value: details?.aircraft_description || details?.category_label || "—",
                  sub: [details?.manufacturer, details?.model].filter(Boolean).join(" ") || undefined,
                },
                { label: "Registered in", value: details?.origin_country || "—" },
                {
                  label: "Route",
                  value:
                    details?.dep_icao || details?.arr_icao
                      ? `${details.dep_icao ?? "?"} → ${details.arr_icao ?? "?"}`
                      : "—",
                },
                {
                  label: "Highest altitude",
                  value: formatAltitude(maxAltitude || details?.baro_altitude_m),
                },
              ].map((card) => (
                <div key={card.label} className="glass-card rounded-3xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{card.label}</p>
                  <p className="mt-2 text-lg font-bold">{card.value}</p>
                  {card.sub ? <p className="mt-1 text-sm text-zinc-400">{card.sub}</p> : null}
                </div>
              ))}
            </section>

            <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Positions saved", value: String(points.length) },
                {
                  label: "Speed",
                  value: formatSpeed(points.at(-1)?.velocity_m_s ?? details?.velocity_m_s ?? null),
                },
                { label: "Climb / descent", value: formatVerticalRate(details?.vertical_rate_m_s) },
                { label: "Squawk", value: details?.squawk || "—" },
              ].map((card) => (
                <div key={card.label} className="glass-card rounded-3xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{card.label}</p>
                  <p className="mt-2 text-2xl font-bold">{card.value}</p>
                </div>
              ))}
            </section>

            {details?.opensky_flights?.length ? (
              <section className="glass-card mt-8 rounded-3xl p-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  Recent flights (OpenSky)
                </h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {details.opensky_flights.map((flight, index) => (
                    <li
                      key={`${flight.first_seen}-${index}`}
                      className="flex flex-wrap justify-between gap-2 rounded-2xl bg-white/[0.03] px-4 py-3 text-zinc-200"
                    >
                      <span>{flight.callsign?.trim() || "Unknown flight"}</span>
                      <span className="text-zinc-400">
                        {flight.departure_airport ?? "?"} → {flight.arrival_airport ?? "?"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="mt-8">
              <h2 className="text-xl font-bold">Saved positions</h2>
              <p className="mt-1 text-sm leading-7 text-zinc-400">
                The breadcrumb trail — every position we recorded for this plane, newest first.
              </p>
              {loading ? <CalendarSkeleton /> : null}
              {trackError ? (
                <ErrorBanner error={trackError} onRetry={loadPage} className="mt-4" />
              ) : null}
              {!loading && !trackError && !points.length ? (
                <div className="glass-card mt-4 rounded-3xl p-8 text-center">
                  <p className="text-zinc-300">No saved positions for this plane yet.</p>
                  <p className="mt-2 text-sm text-zinc-500">
                    Check back later — we record positions as planes pass through your area.
                  </p>
                </div>
              ) : null}
              {!trackError && points.length ? (
                <div className="mt-4 overflow-hidden rounded-3xl border border-white/10">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-white/5 text-xs uppercase tracking-wider text-zinc-400">
                        <tr>
                          <th className="px-4 py-3">Time</th>
                          <th className="hidden px-4 py-3 sm:table-cell">Latitude</th>
                          <th className="hidden px-4 py-3 sm:table-cell">Longitude</th>
                          <th className="px-4 py-3">Altitude</th>
                          <th className="hidden px-4 py-3 md:table-cell">Speed</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentPoints.map((point) => (
                          <tr key={point.observed_at} className="border-t border-white/5">
                            <td className="px-4 py-3 text-zinc-300">
                              {new Date(point.observed_at).toLocaleString()}
                            </td>
                            <td className="hidden px-4 py-3 font-mono text-zinc-300 sm:table-cell">
                              {point.lat.toFixed(4)}
                            </td>
                            <td className="hidden px-4 py-3 font-mono text-zinc-300 sm:table-cell">
                              {point.lon.toFixed(4)}
                            </td>
                            <td className="px-4 py-3 text-zinc-300">{formatAltitude(point.baro_altitude_m)}</td>
                            <td className="hidden px-4 py-3 text-zinc-300 md:table-cell">
                              {formatSpeed(point.velocity_m_s)}
                            </td>
                            <td className="px-4 py-3 text-zinc-300">
                              {point.on_ground ? "On ground" : "In the air"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
