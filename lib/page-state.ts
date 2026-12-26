"use client";

import { useSyncExternalStore } from "react";
import { SHORT } from "./flat-script";

/**
 * Two switches for the whole page.
 * Flat: photos and text instead of 3D, for very short screens, data saving, or when 3D fails.
 * Still: the visitor asked the moving scenes to hold still.
 */
const WIDE = "(min-width: 768px)";
const STILL_KEY = "shaam-still";

let failed = false;
let still: boolean | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  const media = [matchMedia(SHORT), matchMedia(WIDE)];
  listeners.add(listener);
  media.forEach((query) => query.addEventListener("change", listener));
  return () => {
    listeners.delete(listener);
    media.forEach((query) => query.removeEventListener("change", listener));
  };
}

const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const isFlat = () => failed || matchMedia(SHORT).matches || savesData();

export const useFlat = () => useSyncExternalStore(subscribe, isFlat, () => false);
export const useWide = () => useSyncExternalStore(subscribe, () => matchMedia(WIDE).matches, () => false);

export function giveUpOn3D() {
  failed = true;
  tell();
}

export function isStill() {
  if (still === undefined) {
    try {
      still = localStorage.getItem(STILL_KEY) === "1";
    } catch {
      still = false;
    }
  }
  return still;
}

export const useStill = () => useSyncExternalStore(subscribe, isStill, () => false);

export function setStill(next: boolean) {
  still = next;
  try {
    localStorage.setItem(STILL_KEY, next ? "1" : "0");
  } catch {
    // Private windows may refuse storage. The choice then lasts for this visit.
  }
  tell();
}
