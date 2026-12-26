"use client";

import { type RefObject, useEffect, useRef } from "react";

type Journey = { progress: number; pointerX: number; pointerY: number };

/** Feeds a scene with how far its track has scrolled (0 to 1) and where the mouse is (-1 to 1). */
export function useJourney(track: RefObject<HTMLElement | null>, controlsRef: RefObject<Journey>, onMove?: (progress: number) => void) {
  const report = useRefOf(onMove);
  useEffect(() => {
    function measure() {
      // A last scroll can arrive while the page is being taken away.
      if (!track.current) return;
      const { top, height } = track.current.getBoundingClientRect();
      // The frame inside, not the window: a phone window changes height when its address bar hides.
      const room = height - (track.current.firstElementChild as HTMLElement).offsetHeight;
      const progress = room > 10 ? Math.min(1, Math.max(0, -top / room)) : 0;
      controlsRef.current.progress = progress;
      report.current?.(progress);
    }
    function point(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      controlsRef.current.pointerX = (event.clientX / innerWidth) * 2 - 1;
      controlsRef.current.pointerY = (event.clientY / innerHeight) * 2 - 1;
    }
    measure();
    addEventListener("scroll", measure, { passive: true });
    addEventListener("resize", measure);
    addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("scroll", measure);
      removeEventListener("resize", measure);
      removeEventListener("pointermove", point);
    };
  }, [track, controlsRef, report]);
}

function useRefOf<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}
