import Image from "next/image";
import Link from "next/link";

export function HomeHero({ planeCount }: { planeCount?: number }) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem]">
      <div className="absolute inset-0">
        <Image
          src="/images/hero-boeing.png"
          alt="Boeing 777X flying above golden clouds at sunset"
          fill
          priority
          className="object-cover object-center"
          sizes="(max-width: 768px) 100vw, 1280px"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/30" />
      </div>

      <div className="relative px-6 py-14 sm:px-10 sm:py-20 lg:px-14 lg:py-24">
        <p className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          Live airspace worldwide
        </p>

        <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
          Spot planes near you —{" "}
          <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">
            anywhere on Earth
          </span>
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-8 text-zinc-300 sm:text-lg">
          SkyVault watches the sky above your home and shows you what's flying overhead right now.
          Boeing, Airbus, helicopters, Cessnas — wherever you are. No aviation degree needed, just
          curiosity and a view of the sky.
        </p>

        <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-400 sm:text-base">
          Set your location anywhere in the world — London, Tokyo, São Paulo, Sydney — and see live
          traffic in your patch of airspace. From casual backyard spotting to serious logbook
          tracking.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <a
            href="#plane-list"
            className="rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
          >
            See planes now
          </a>
          <Link
            href="/calendar"
            className="rounded-2xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
          >
            Past flights
          </Link>
        </div>

        {planeCount != null && planeCount > 0 ? (
          <p className="mt-8 inline-flex rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-zinc-300 backdrop-blur-md">
            Right now: <span className="ml-1 font-semibold text-amber-200">{planeCount} planes</span>{" "}
            in your patch of sky
          </p>
        ) : null}
      </div>
    </section>
  );
}
