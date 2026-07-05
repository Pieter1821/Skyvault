"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NavBar } from "@/components/NavBar";
import { CalendarSkeleton } from "@/components/ui/Skeleton";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { formatAltitude, type HistoryItem } from "@/lib/api";
import { apiErrorFromResponse } from "@/lib/errors";

function toIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState(toIsoDate(new Date()));
  const [flights, setFlights] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const quickDates = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - index);
      return toIsoDate(date);
    });
  }, []);

  async function loadHistory(date: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/history?date=${date}`, { cache: "no-store" });
      if (!res.ok) throw await apiErrorFromResponse(res, `/api/history?date=${date}`);
      const data = await res.json();
      setFlights(data.flights ?? []);
      setLoadedFor(date);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell text-white">
      <NavBar active="/calendar" />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="text-3xl font-bold sm:text-4xl">Past flights</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-400 sm:text-base">
          Pick a day and see which planes flew over your home. Handy for checking what you heard
          yesterday evening, or building your spotting logbook over time.
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-zinc-500">
          We only have data from days after you started using SkyVault — so don't stress if early
          dates come up empty.
        </p>

        <section className="mt-8 grid gap-6 lg:grid-cols-[300px_1fr]">
          <div className="glass-card rounded-3xl p-6">
            <label htmlFor="date" className="text-sm font-medium text-zinc-300">
              Select date
            </label>
            <input
              id="date"
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white"
            />
            <button
              type="button"
              onClick={() => loadHistory(selectedDate)}
              disabled={loading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 py-3 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? <LoadingSpinner size="sm" label="Loading" /> : null}
              {loading ? "Loading…" : "Load flights"}
            </button>
            <div className="mt-6 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Recent days</p>
              {quickDates.map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => {
                    setSelectedDate(date);
                    loadHistory(date);
                  }}
                  className="block w-full rounded-2xl px-4 py-2.5 text-left text-sm text-zinc-300 transition hover:bg-white/5"
                >
                  {date}
                </button>
              ))}
            </div>
          </div>

          <div>
            {loading ? <CalendarSkeleton /> : null}
            {error && !loading ? (
              <ErrorBanner error={error} onRetry={() => loadHistory(selectedDate)} variant="card" />
            ) : null}
            {!loading && loadedFor && !error && !flights.length ? (
              <div className="glass-card rounded-3xl border border-dashed border-white/10 p-10 text-center">
                <p className="text-4xl">📅</p>
                <p className="mt-4 text-lg font-medium text-zinc-200">Nothing saved for {loadedFor}</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-zinc-400">
                  Either the sky was quiet that day, or we hadn't started tracking yet. Try another
                  date — recent days usually have more action.
                </p>
              </div>
            ) : null}
            {!loading && flights.length ? (
              <div className="overflow-hidden rounded-3xl border border-white/10">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-white/5 text-xs uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">Callsign</th>
                      <th className="px-4 py-3">Plane ID</th>
                      <th className="hidden px-4 py-3 sm:table-cell">First seen</th>
                      <th className="hidden px-4 py-3 md:table-cell">Last seen</th>
                      <th className="hidden px-4 py-3 lg:table-cell">Highest altitude</th>
                      <th className="px-4 py-3">From → To</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flights.map((flight) => (
                      <tr key={`${flight.icao24}-${flight.first_seen}`} className="border-t border-white/5 hover:bg-white/5">
                        <td className="px-4 py-3">
                          <Link href={`/aircraft/${flight.icao24}?date=${loadedFor}`} className="font-medium text-amber-200">
                            {flight.callsign || "—"}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-300">{flight.icao24.toUpperCase()}</td>
                        <td className="hidden px-4 py-3 text-zinc-300 sm:table-cell">
                          {new Date(flight.first_seen).toLocaleTimeString()}
                        </td>
                        <td className="hidden px-4 py-3 text-zinc-300 md:table-cell">
                          {new Date(flight.last_seen).toLocaleTimeString()}
                        </td>
                        <td className="hidden px-4 py-3 text-zinc-300 lg:table-cell">
                          {formatAltitude(flight.max_altitude_m)}
                        </td>
                        <td className="px-4 py-3 text-zinc-300">
                          {[flight.dep_icao, flight.arr_icao].filter(Boolean).join(" → ") || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
}
