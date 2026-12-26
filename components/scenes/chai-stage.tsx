"use client";

import type { ReactNode } from "react";
import { Shot } from "@/components/three/shot";

const load = () => import("@/lib/three/chai-scene").then((module) => module.chaiScene);
const BEATS = [0.13, 0.46, 0.81];

export function ChaiStage({ children }: { children: ReactNode }) {
  return (
    <Shot id="visit" title="last-orders" tone="midnight" load={load} beats={BEATS}>
      {children}
    </Shot>
  );
}
