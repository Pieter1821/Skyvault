"use client";

import { AircraftInfoPanel } from "@/components/AircraftInfoPanel";
import { AircraftList, useLiveAircraft } from "@/components/AircraftList";
import { AviationGallery } from "@/components/AviationGallery";
import { HomeHero } from "@/components/HomeHero";
import { NavBar } from "@/components/NavBar";
import { AirlineSpotlight } from "@/components/AirlineSpotlight";
import { StatCard } from "@/components/StatCard";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { exportAircraftToExcel } from "@/lib/export-aircraft";
import { useAutoLocation } from "@/lib/use-auto-location";
import { useCallback, useEffect, useState } from "react";

import type { HealthResponse, LiveAircraft, StatsResponse } from "@/lib/api";

export function LiveDashboard() {
  const { aircraft, loading, error, updatedAt, retry } = useLiveAircraft(10000);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const { home, status: locationStatus, message: locationMessage } = useAutoLocation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exportRows, setExportRows] = useState<LiveAircraft[]>([]);

  const handleFilteredChange = useCallback((filtered: LiveAircraft[]) => {
    setExportRows(filtered);
  }, []);

  useEffect(() => {
    async function loadMeta() {
      try {
        const [healthRes, statsRes] = await Promise.all([
          fetch("/api/health"),
          fetch("/api/stats"),
        ]);
        if (healthRes.ok) setHealth(await healthRes.json());
        if (statsRes.ok) setStats(await statsRes.json());
      } catch {
        // Dashboard still works without meta cards.
      } finally {
        setMetaLoading(false);
      }
    }
    loadMeta();
    const id = window.setInterval(loadMeta, 30000);
    return () => window.clearInterval(id);
  }, []);

  const initialLoad = loading && aircraft.length === 0;

  return (
    <div className="page-shell text-white">
      <NavBar active="/" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <HomeHero planeCount={initialLoad ? undefined : aircraft.length} />

        {locationStatus === "detecting" ? (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300">
            <LoadingSpinner size="sm" label="Finding location" />
            Finding your spot on the map…
          </div>
        ) : null}

        {locationMessage && locationStatus !== "ready" ? (
          <p className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-100">
            {locationMessage} Head to Settings if you want to set it manually, no worries.
          </p>
        ) : null}

        {home ? (
          <p className="mt-4 text-sm text-zinc-500">
            Watching the sky around {home.lat.toFixed(2)}°, {home.lng.toFixed(2)}° — your local patch.
          </p>
        ) : null}

        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Planes near you"
            value={initialLoad ? "—" : aircraft.length}
            hint={updatedAt ? `Updated ${new Date(updatedAt).toLocaleTimeString()}` : "Refreshing every 10 sec"}
            loading={initialLoad}
          />
          <StatCard
            label="Planes ever seen"
            value={stats?.aircraft_tracked ?? "—"}
            hint="Total saved in your area"
            loading={metaLoading}
          />
          <StatCard
            label="Data feed"
            value={health?.opensky_configured ? "Live" : "Offline"}
            hint={health?.opensky_configured ? "Connected to OpenSky" : "Not connected yet"}
            loading={metaLoading}
          />
          <StatCard
            label="System"
            value={health?.status ?? "—"}
            hint="All systems go"
            loading={metaLoading}
          />
        </section>

        {selectedId ? (
          <section className="mt-8">
            <AircraftInfoPanel icao24={selectedId} onClose={() => setSelectedId(null)} />
          </section>
        ) : null}

        <section className="mt-10">
          <AirlineSpotlight />
        </section>

        <AviationGallery />

        <section className="glass-card mt-10 rounded-[2rem] p-6 sm:p-8">
          <h2 className="text-xl font-bold text-amber-100">Tips for proper plane spotters</h2>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-zinc-400">
            Whether you're a casual sky-watcher or a full-on avgeek, here's how to get the most out
            of SkyVault. It's simple once you know the tricks.
          </p>
          <ul className="mt-5 grid gap-3 text-sm leading-7 text-zinc-300 sm:grid-cols-2">
            <li className="rounded-2xl bg-white/[0.03] px-4 py-3">
              Filter by airliner or helicopter — focus on what floats your boat
            </li>
            <li className="rounded-2xl bg-white/[0.03] px-4 py-3">
              Search Boeing, Airbus, Cessna, Emirates, or any airline name
            </li>
            <li className="rounded-2xl bg-white/[0.03] px-4 py-3">
              Tap a row for route, altitude, speed, and squawk — the full story
            </li>
            <li className="rounded-2xl bg-white/[0.03] px-4 py-3">
              Export your filtered list to Excel for your logbook
            </li>
            <li className="rounded-2xl bg-white/[0.03] px-4 py-3">
              Check Calendar for what flew past on previous days
            </li>
            <li className="rounded-2xl bg-white/[0.03] px-4 py-3">
              Low-flying choppers and light aircraft — gold near local airports
            </li>
          </ul>
        </section>

        <section id="plane-list" className="mt-10 scroll-mt-24">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Plane list</h2>
              <p className="mt-1 max-w-xl text-sm leading-7 text-zinc-400">
                Everything overhead right now. Tap a row for the full dossier, or use search and
                filters to narrow it down. Updates every 10 seconds.
              </p>
            </div>
            <button
              type="button"
              disabled={initialLoad || (!!error && !aircraft.length) || exportRows.length === 0}
              onClick={() => exportAircraftToExcel(exportRows.length ? exportRows : aircraft)}
              className="rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Export to Excel
            </button>
          </div>

          <AircraftList
            aircraft={aircraft}
            loading={initialLoad}
            refreshing={loading && aircraft.length > 0}
            error={error}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onFilteredChange={handleFilteredChange}
            onRetry={retry}
          />
        </section>
      </main>
    </div>
  );
}
