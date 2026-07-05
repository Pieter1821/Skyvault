import { describe, expect, it } from "vitest";

import type { LiveAircraft } from "@/lib/api";
import {
  effectiveAircraftFamily,
  filterAndSortAircraft,
  paginate,
  totalPages,
} from "@/lib/filter-aircraft";

function aircraft(partial: Partial<LiveAircraft> & { icao24: string }): LiveAircraft {
  return {
    icao24: partial.icao24,
    callsign: partial.callsign ?? partial.icao24,
    airline_code: partial.airline_code ?? null,
    airline_name: partial.airline_name ?? null,
    origin_country: partial.origin_country ?? "United Kingdom",
    lat: partial.lat ?? 51.5,
    lon: partial.lon ?? -0.1,
    baro_altitude_m: partial.baro_altitude_m ?? 9000,
    geo_altitude_m: partial.geo_altitude_m ?? null,
    velocity_m_s: partial.velocity_m_s ?? 200,
    vertical_rate_m_s: partial.vertical_rate_m_s ?? 0,
    true_track_deg: partial.true_track_deg ?? 90,
    heading_label: partial.heading_label ?? null,
    on_ground: partial.on_ground ?? false,
    squawk: partial.squawk ?? null,
    observed_at: partial.observed_at ?? new Date().toISOString(),
    category: partial.category ?? null,
    category_label: partial.category_label ?? null,
    manufacturer: partial.manufacturer ?? null,
    model: partial.model ?? null,
    type_code: partial.type_code ?? null,
    aircraft_description: partial.aircraft_description ?? null,
    aircraft_family: partial.aircraft_family ?? null,
    is_rare: partial.is_rare ?? false,
    rarity_label: partial.rarity_label ?? null,
    position_source: partial.position_source ?? null,
    position_source_label: partial.position_source_label ?? null,
  };
}

describe("effectiveAircraftFamily", () => {
  it("uses explicit family when set", () => {
    expect(effectiveAircraftFamily(aircraft({ icao24: "a", aircraft_family: "helicopter" }))).toBe(
      "helicopter",
    );
  });

  it("infers airliner from description", () => {
    expect(
      effectiveAircraftFamily(
        aircraft({ icao24: "b", aircraft_description: "Boeing 737-800", aircraft_family: null }),
      ),
    ).toBe("airliner");
  });
});

describe("filterAndSortAircraft", () => {
  const sample = [
    aircraft({ icao24: "aaa", callsign: "BAW123", baro_altitude_m: 10000, on_ground: false }),
    aircraft({ icao24: "bbb", callsign: "EZY456", baro_altitude_m: 5000, on_ground: true }),
    aircraft({ icao24: "ccc", callsign: "RCH789", baro_altitude_m: 12000, on_ground: false }),
  ];

  it("filters by airborne status", () => {
    const result = filterAndSortAircraft(sample, {
      search: "",
      status: "airborne",
      sort: "callsign",
      type: "all",
      rareOnly: false,
    });
    expect(result).toHaveLength(2);
    expect(result.every((item) => !item.on_ground)).toBe(true);
  });

  it("sorts by altitude descending", () => {
    const result = filterAndSortAircraft(sample, {
      search: "",
      status: "all",
      sort: "altitude",
      type: "all",
      rareOnly: false,
    });
    expect(result.map((item) => item.icao24)).toEqual(["ccc", "aaa", "bbb"]);
  });

  it("searches callsign", () => {
    const result = filterAndSortAircraft(sample, {
      search: "ezy",
      status: "all",
      sort: "callsign",
      type: "all",
      rareOnly: false,
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.icao24).toBe("bbb");
  });

  it("filters rare aircraft only", () => {
    const withRare = [
      ...sample,
      aircraft({ icao24: "ddd", callsign: "GLD001", is_rare: true, rarity_label: "Glider" }),
    ];
    const result = filterAndSortAircraft(withRare, {
      search: "",
      status: "all",
      sort: "callsign",
      type: "all",
      rareOnly: true,
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.icao24).toBe("ddd");
  });
});

describe("pagination helpers", () => {
  it("paginates and computes page count", () => {
    const items = [1, 2, 3, 4, 5];
    expect(paginate(items, 2, 2)).toEqual([3, 4]);
    expect(totalPages(5, 2)).toBe(3);
    expect(totalPages(0, 10)).toBe(1);
  });
});
