import * as XLSX from "xlsx";
import type { LiveAircraft } from "@/lib/api";
import { formatAltitude, formatSpeed } from "@/lib/api";

function aircraftStatus(item: LiveAircraft) {
  return item.on_ground ? "On ground" : "In the air";
}

export function exportAircraftToExcel(
  aircraft: LiveAircraft[],
  filenamePrefix = "skyvault-planes",
) {
  const rows = aircraft.map((item) => ({
    Callsign: item.callsign?.trim() || "",
    Airline: item.airline_name || "",
    "Airline code": item.airline_code || "",
    "Plane ID": item.icao24.toUpperCase(),
    "Aircraft type": item.aircraft_description || item.category_label || "",
    Manufacturer: item.manufacturer || "",
    Model: item.model || "",
    "Type code": item.type_code || "",
    Rare: item.is_rare ? item.rarity_label || "Yes" : "",
    Country: item.origin_country || "",
    Altitude: formatAltitude(item.baro_altitude_m),
    "GPS altitude": formatAltitude(item.geo_altitude_m),
    Speed: formatSpeed(item.velocity_m_s),
    Heading: item.heading_label || "",
    Squawk: item.squawk || "",
    "Data source": item.position_source_label || "",
    "Altitude (m)": item.baro_altitude_m ?? "",
    "Speed (m/s)": item.velocity_m_s ?? "",
    Status: aircraftStatus(item),
    Latitude: item.lat,
    Longitude: item.lon,
    "Last seen": new Date(item.observed_at).toLocaleString(),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 18 },
    { wch: 12 },
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
    { wch: 22 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Planes");

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}-${stamp}.xlsx`);
}
