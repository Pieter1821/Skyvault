import Image from "next/image";

export function AirlineSpotlight() {
  return (
    <section className="glass-card overflow-hidden rounded-[2rem] md:rounded-[2.5rem]">
      <div className="grid gap-0 lg:grid-cols-2">
        <div className="relative min-h-[240px] sm:min-h-[320px] lg:min-h-[400px]">
          <Image
            src="/images/saa-spotlight.png"
            alt="Commercial airliner flying above clouds at golden hour"
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-slate-950/60" />
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300/80">
            Airlines worldwide
          </p>
          <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
            Track carriers on any route
          </h2>
          <p className="mt-4 text-sm leading-7 text-zinc-300 sm:text-base">
            Search by airline name or callsign — Emirates, United, Lufthansa, Qantas, or your
            local carrier. Filter by airliner to focus on the big jets, or switch to helicopters
            and light aircraft for low-level action near regional airports.
          </p>
          <p className="mt-3 text-sm leading-7 text-zinc-400">
            SkyVault works wherever OpenSky has coverage. Set your home coordinates and we watch
            the box of airspace around you, whether that's over Europe, the Americas, Asia, or
            Africa.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-zinc-300">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-amber-400">✦</span>
              EGLL — London Heathrow
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-amber-400">✦</span>
              KJFK — New York JFK
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-amber-400">✦</span>
              YSSY — Sydney Kingsford Smith
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
