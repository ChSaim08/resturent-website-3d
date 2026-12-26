"use client";

import { useSyncExternalStore } from "react";
import { HOURS_SUMMARY, tonight } from "@/lib/hours";

function everyHalfMinute(onChange: () => void) {
  const id = setInterval(onChange, 30_000);
  return () => clearInterval(id);
}

/** Shows the regular hours until the browser knows what time it is in Lahore. */
export function Tonight() {
  return useSyncExternalStore(
    everyHalfMinute,
    () => tonight(new Date()),
    () => HOURS_SUMMARY,
  );
}
