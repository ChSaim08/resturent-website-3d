"use client";

import type { ReactNode } from "react";
import { Shot } from "@/components/three/shot";

const load = () => import("@/lib/three/smoke-scene").then((module) => module.smokeScene);
const BEATS = [0.17, 0.4, 0.71];

export function CoalsStage({ children }: { children: ReactNode }) {
  return (
    <Shot title="coals" tone="char" load={load} beats={BEATS}>
      {children}
    </Shot>
  );
}
