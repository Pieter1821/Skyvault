"use client";

import type { ReactNode } from "react";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { GridBackground } from "@/components/ui/grid-background";
import { Meteors } from "@/components/ui/meteors";
import { NavBar } from "@/components/NavBar";

export function PageShell({
  active,
  children,
}: {
  active?: string;
  children: ReactNode;
}) {
  return (
    <AuroraBackground>
      <GridBackground />
      <BackgroundBeams className="opacity-30" />
      <Meteors number={12} />
      <NavBar active={active} />
      <main className="relative mx-auto max-w-7xl px-6 pb-16 pt-28">{children}</main>
    </AuroraBackground>
  );
}
