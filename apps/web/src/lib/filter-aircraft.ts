import type { LiveAircraft } from "@/lib/api";

export type StatusFilter = "all" | "airborne" | "ground";
export type SortOption = "callsign" | "altitude" | "speed" | "airline" | "rare";
export type TypeFilter = "all" | "airliner" | "helicopter" | "small" | "glider" | "other";

export type AircraftFilters = {
  search: string;
  status: StatusFilter;
  sort: SortOption;
  type: TypeFilter;
  rareOnly: boolean;
};

export const DEFAULT_AIRCRAFT_FILTERS: AircraftFilters = {
  search: "",
  status: "all",
  sort: "callsign",
  type: "all",
  rareOnly: false,
};

export const TYPE_FILTER_OPTIONS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "All types" },
  { id: "airliner", label: "Airliners" },
  { id: "helicopter", label: "Helicopters" },
  { id: "small", label: "Small planes" },
  { id: "glider", label: "Gliders" },
  { id: "other", label: "Other" },
];

function searchHaystack(item: LiveAircraft): string {
  return [
    item.aircraft_family,
    item.aircraft_description,
    item.manufacturer,
    item.model,
    item.type_code,
    item.category_label,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function effectiveAircraftFamily(item: LiveAircraft): TypeFilter {
  const family = item.aircraft_family;
  if (family === "airliner" || family === "helicopter" || family === "small" || family === "glider") {
    return family;
  }

  const haystack = searchHaystack(item);
  if (/helicopter|rotor|sikorsky|ec35|as50/.test(haystack)) return "helicopter";
  if (/glider|sailplane/.test(haystack)) return "glider";
  if (/boeing|airbus|embraer|737|777|787|a320|a330|a350|wide-body|large jet|heavy/.test(haystack)) {
    return "airliner";
  }
  if (/cessna|piper|cirrus|beechcraft|light plane|small plane|ultralight|caravan|king air/.test(haystack)) {
    return "small";
  }
  return "other";
}

export function filterAndSortAircraft(
  aircraft: LiveAircraft[],
  filters: AircraftFilters,
): LiveAircraft[] {
  const query = filters.search.trim().toLowerCase();

  let result = aircraft.filter((item) => {
    if (filters.rareOnly && !item.is_rare) return false;
    if (filters.status === "airborne" && item.on_ground) return false;
    if (filters.status === "ground" && !item.on_ground) return false;
    if (filters.type !== "all" && effectiveAircraftFamily(item) !== filters.type) return false;

    if (!query) return true;

    const haystack = [
      item.callsign,
      item.airline_name,
      item.airline_code,
      item.icao24,
      item.origin_country,
      item.category_label,
      item.aircraft_description,
      item.manufacturer,
      item.model,
      item.type_code,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });

  result = [...result].sort((a, b) => {
    switch (filters.sort) {
      case "rare":
        return Number(b.is_rare) - Number(a.is_rare) || (a.callsign ?? a.icao24).localeCompare(b.callsign ?? b.icao24);
      case "altitude":
        return (b.baro_altitude_m ?? -1) - (a.baro_altitude_m ?? -1);
      case "speed":
        return (b.velocity_m_s ?? -1) - (a.velocity_m_s ?? -1);
      case "airline":
        return (a.airline_name ?? "zzz").localeCompare(b.airline_name ?? "zzz");
      case "callsign":
      default:
        return (a.callsign ?? a.icao24).localeCompare(b.callsign ?? b.icao24);
    }
  });

  return result;
}

export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export function totalPages(itemCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(itemCount / pageSize));
}

export function aircraftDisplayType(item: LiveAircraft): string {
  return item.aircraft_description || item.category_label || "Unknown type";
}
