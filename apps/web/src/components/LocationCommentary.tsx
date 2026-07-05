"use client";

function LocationCommentary({
  commentary,
  place,
  mapsUrl,
  nearestAirport,
  nearestAirportKm,
  distanceFromHomeKm,
  directionFromHome,
}: {
  commentary: string | null | undefined;
  place: string | null | undefined;
  mapsUrl: string | null | undefined;
  nearestAirport: string | null | undefined;
  nearestAirportKm: number | null | undefined;
  distanceFromHomeKm: number | null | undefined;
  directionFromHome: string | null | undefined;
}) {
  if (!commentary && !place) return null;

  return (
    <div className="rounded-3xl border border-sky-400/30 bg-sky-950/40 p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">Where is it now?</p>
      {commentary ? (
        <p className="mt-3 text-base leading-7 text-white">{commentary}</p>
      ) : place ? (
        <p className="mt-3 text-base leading-7 text-white">Flying over {place}.</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3 text-sm text-zinc-300">
        {place ? <span>Area: {place}</span> : null}
        {nearestAirport && nearestAirportKm != null ? (
          <span>
            Nearest airport: {nearestAirport} ({nearestAirportKm} km)
          </span>
        ) : null}
        {distanceFromHomeKm != null && directionFromHome ? (
          <span>
            From you: {distanceFromHomeKm} km {directionFromHome}
          </span>
        ) : null}
      </div>

      {mapsUrl ? (
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-black hover:bg-sky-400"
        >
          Open in Google Maps
        </a>
      ) : null}
    </div>
  );
}

export { LocationCommentary };
