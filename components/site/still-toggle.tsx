"use client";

import { setStill, useStill } from "@/lib/page-state";

/** Holds smoke, embers and lamps still. The scenes keep following the scroll. */
export function StillToggle() {
  const still = useStill();
  return (
    <button type="button" aria-pressed={still} onClick={() => setStill(!still)} className="nav-link still-toggle">
      {still ? "Moving scenes are paused. Play" : "Pause moving scenes"}
    </button>
  );
}
