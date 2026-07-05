"use client";

import { ErrorBanner } from "@/components/ErrorBanner";
import { AircraftTableSkeleton } from "@/components/ui/Skeleton";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LiveAircraft, formatAltitude, formatSpeed } from "@/lib/api";
import { apiErrorFromResponse } from "@/lib/errors";
import {
  aircraftDisplayType,
  DEFAULT_AIRCRAFT_FILTERS,
  filterAndSortAircraft,
  paginate,
  totalPages,
  TYPE_FILTER_OPTIONS,
  type AircraftFilters,
  type SortOption,
  type StatusFilter,
  type TypeFilter,
} from "@/lib/filter-aircraft";
import { cn } from "@/lib/utils";

const PAGE_SIZES = [25, 50, 100] as const;

function AircraftFiltersBar({
  filters,
  onChange,
  resultCount,
  totalCount,
}: {
  filters: AircraftFilters;
  onChange: (filters: AircraftFilters) => void;
  resultCount: number;
  totalCount: number;
}) {
  return (
    <div className="space-y-4 border-b border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[220px] flex-1 text-sm">
          <span className="mb-1.5 block font-medium text-zinc-300">Search</span>
          <input
            type="search"
            value={filters.search}
            onChange={(event) => onChange({ ...filters, search: event.target.value })}
            placeholder="Try Boeing, helicopter, Cessna, Emirates, United…"
            className="w-full rounded-2xl border border-white/15 bg-black/40 px-4 py-3 text-base text-white placeholder:text-zinc-500"
          />
        </label>

        <label className="text-sm">
          <span className="mb-1.5 block font-medium text-zinc-300">Status</span>
          <select
            value={filters.status}
            onChange={(event) => onChange({ ...filters, status: event.target.value as StatusFilter })}
            className="rounded-2xl border border-white/15 bg-black/40 px-3 py-2.5 text-white"
          >
            <option value="all">All planes</option>
            <option value="airborne">In the air only</option>
            <option value="ground">On the ground only</option>
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1.5 block font-medium text-zinc-300">Sort by</span>
          <select
            value={filters.sort}
            onChange={(event) => onChange({ ...filters, sort: event.target.value as SortOption })}
            className="rounded-2xl border border-white/15 bg-black/40 px-3 py-2.5 text-white"
          >
            <option value="callsign">Callsign</option>
            <option value="airline">Airline</option>
            <option value="altitude">Highest altitude</option>
            <option value="speed">Fastest</option>
            <option value="rare">Rare first</option>
          </select>
        </label>

        <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={filters.rareOnly}
            onChange={(event) => onChange({ ...filters, rareOnly: event.target.checked })}
            className="size-4 rounded border-white/20 bg-black/40 accent-amber-400"
          />
          Rare only
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {TYPE_FILTER_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange({ ...filters, type: option.id })}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium transition",
              filters.type === option.id
                ? "bg-sky-500 text-black"
                : "border border-white/15 bg-black/30 text-zinc-300 hover:bg-white/10",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <p className="text-sm text-zinc-400">
        Showing <span className="font-medium text-white">{resultCount}</span> of{" "}
        <span className="font-medium text-white">{totalCount}</span> planes near you
      </p>
    </div>
  );
}

function PaginationBar({
  page,
  pageSize,
  itemCount,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  itemCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}) {
  const pages = totalPages(itemCount, pageSize);
  const start = itemCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, itemCount);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-sm text-zinc-400">
        {itemCount === 0 ? "No results" : `${start}–${end} of ${itemCount}`}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          Per page
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-white"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span className="min-w-20 text-center text-sm text-zinc-300">
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => onPageChange(page + 1)}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export function AircraftList({
  aircraft,
  loading,
  refreshing,
  error,
  onRetry,
  selectedId,
  onSelect,
  onFilteredChange,
}: {
  aircraft: LiveAircraft[];
  loading?: boolean;
  refreshing?: boolean;
  error?: unknown;
  onRetry?: () => void;
  selectedId?: string | null;
  onSelect?: (icao24: string) => void;
  onFilteredChange?: (filtered: LiveAircraft[]) => void;
}) {
  const [filters, setFilters] = useState<AircraftFilters>(DEFAULT_AIRCRAFT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);

  const filtered = useMemo(() => filterAndSortAircraft(aircraft, filters), [aircraft, filters]);
  const pageItems = useMemo(() => paginate(filtered, page, pageSize), [filtered, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [filters.search, filters.status, filters.sort, filters.type, filters.rareOnly, pageSize, aircraft.length]);

  useEffect(() => {
    onFilteredChange?.(filtered);
  }, [filtered, onFilteredChange]);

  if (loading) {
    return <AircraftTableSkeleton rows={10} />;
  }

  if (error && !aircraft.length) {
    return <ErrorBanner error={error} onRetry={onRetry} variant="card" />;
  }

  if (!aircraft.length) {
    return (
      <div className="glass-card rounded-3xl border border-dashed border-white/10 p-10 text-center">
        <p className="text-4xl">🛩️</p>
        <p className="mt-4 text-lg font-medium text-zinc-200">Sky's quiet right now</p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-zinc-400">
          No planes in your patch at the moment. We check every 30 seconds — something will pop up
          when traffic passes through. Grab a coffee and check back soon.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {refreshing ? (
        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-zinc-400">
          <LoadingSpinner size="sm" label="Refreshing" />
          Refreshing plane list…
        </div>
      ) : null}

      {error ? (
        <ErrorBanner error={error} onRetry={onRetry} className="!p-4" />
      ) : null}

    <div className="overflow-hidden rounded-3xl border border-white/10">
      <AircraftFiltersBar
        filters={filters}
        onChange={setFilters}
        resultCount={filtered.length}
        totalCount={aircraft.length}
      />

      {filtered.length === 0 ? (
        <div className="p-8 text-center text-zinc-400">
          No planes match your filters. Try clearing the search or changing the status filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-3">Callsign</th>
                <th className="px-4 py-3">Airline</th>
                <th className="px-4 py-3">Plane ID</th>
                <th className="px-4 py-3">Aircraft</th>
                <th className="px-4 py-3">Rare</th>
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3">Altitude</th>
                <th className="px-4 py-3">Speed</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item) => (
                <tr
                  key={item.icao24}
                  onClick={() => onSelect?.(item.icao24)}
                  className={cn(
                    "cursor-pointer border-t border-white/5 transition hover:bg-white/5",
                    selectedId === item.icao24 && "bg-sky-500/10",
                  )}
                >
                  <td className="px-4 py-3 font-medium text-sky-200">
                    <Link href={`/aircraft/${item.icao24}`} onClick={(event) => event.stopPropagation()}>
                      {item.callsign || "—"}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{item.airline_name || "—"}</td>
                  <td className="px-4 py-3 font-mono text-zinc-300">{item.icao24.toUpperCase()}</td>
                  <td className="px-4 py-3 text-zinc-200">{aircraftDisplayType(item)}</td>
                  <td className="px-4 py-3">
                    {item.is_rare ? (
                      <span
                        className="rounded-full bg-violet-500/20 px-2 py-1 text-xs font-medium text-violet-200"
                        title={item.rarity_label ?? "Rare aircraft"}
                      >
                        {item.rarity_label ?? "Rare"}
                      </span>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{item.origin_country || "—"}</td>
                  <td className="px-4 py-3 text-zinc-300">{formatAltitude(item.baro_altitude_m)}</td>
                  <td className="px-4 py-3 text-zinc-300">{formatSpeed(item.velocity_m_s)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-1 text-xs font-medium",
                        item.on_ground
                          ? "bg-amber-500/20 text-amber-200"
                          : "bg-emerald-500/20 text-emerald-200",
                      )}
                    >
                      {item.on_ground ? "On ground" : "In the air"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        page={page}
        pageSize={pageSize}
        itemCount={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </div>
    </div>
  );
}

export function useLiveAircraft(refreshMs = 10000) {
  const [aircraft, setAircraft] = useState<LiveAircraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const retry = useCallback(() => {
    setLoading(true);
    setReloadToken((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await fetch("/api/live/aircraft", { cache: "no-store" });
        if (!res.ok) {
          throw await apiErrorFromResponse(res, "/api/live/aircraft");
        }
        const data = await res.json();
        if (!active) return;
        setAircraft(data.aircraft ?? []);
        setUpdatedAt(data.updated_at ?? null);
        setError(null);
      } catch (err) {
        if (active) setError(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    const id = window.setInterval(load, refreshMs);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [refreshMs, reloadToken]);

  return { aircraft, loading, error, updatedAt, retry };
}
