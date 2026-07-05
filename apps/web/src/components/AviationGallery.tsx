import Image from "next/image";

export function AviationGallery() {
  return (
    <section className="relative mt-10 overflow-hidden rounded-[2rem] md:rounded-[2.5rem]">
      <div className="absolute inset-0">
        <Image
          src="/images/hero-collage.png"
          alt="Collage of aircraft at sunset — runway, cabin, wing view, and takeoff"
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 1280px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/40" />
      </div>
      <div className="relative px-6 py-16 sm:px-10 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300/80">
          Built for plane spotters
        </p>
        <h2 className="mt-3 max-w-xl text-2xl font-bold text-white sm:text-3xl">
          Your window onto global airspace
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
          From hearing a jet in the garden to building a proper logbook — SkyVault makes plane
          spotting simple anywhere on the planet. No fancy equipment needed, just curiosity and a
          decent view of the sky.
        </p>
      </div>
    </section>
  );
}
