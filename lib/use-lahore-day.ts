"use client";

import { useSyncExternalStore } from "react";
import { lahoreDay } from "./hours";

function everyMinute(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}

/** Today's date in Lahore, or null in the prebuilt page, which cannot know it. */
export const useLahoreDay = () =>
  useSyncExternalStore<string | null>(everyMinute, () => lahoreDay(new Date()), () => null);
