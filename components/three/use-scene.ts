"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { giveUpOn3D, useFlat } from "@/lib/page-state";

const CALM = "(prefers-reduced-motion: reduce)";
/** How long a phone may take to hand the graphics back after taking them away. */
const PATIENCE = 4000;

/** Starts a scene on a canvas and returns the function that stops it. */
export type StartScene<Controls> = (canvas: HTMLCanvasElement, controls: Controls) => Promise<() => void>;

/**
 * Runs a 3D scene while its canvas is within a few screens, and frees its memory further away.
 * Visitors who prefer less motion, or whose browser cannot run it, get photos instead.
 * `load` must be defined outside the component so it never changes.
 */
export function useScene<Controls>(controls: RefObject<Controls>, load: () => Promise<StartScene<Controls>>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const flat = useFlat();

  useEffect(() => {
    if (flat || matchMedia(CALM).matches) return;
    const element = canvas.current!;
    let stop: (() => void) | undefined;
    let wanted = false;
    let busy = false;
    let gone = false;
    let waiting = 0;

    async function settle() {
      if (busy) return;
      busy = true;
      try {
        while (!gone && wanted !== !!stop) {
          if (wanted) {
            const end = await (await load())(element, controls.current);
            if (gone) return end();
            stop = end;
            setReady(true);
          } else {
            setReady(false);
            stop?.();
            stop = undefined;
          }
        }
      } catch {
        if (!gone) giveUpOn3D();
      } finally {
        busy = false;
      }
    }

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      wanted = true;
      settle();
    }, { rootMargin: "250% 0px" });
    const far = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) return;
      wanted = false;
      settle();
    }, { rootMargin: "400% 0px" });
    near.observe(element);
    far.observe(element);

    // Phones may take the graphics away when memory runs short.
    const lost = () => {
      setReady(false);
      waiting = window.setTimeout(giveUpOn3D, PATIENCE);
    };
    const back = () => {
      clearTimeout(waiting);
      if (stop) setReady(true);
    };
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", back);
    return () => {
      gone = true;
      clearTimeout(waiting);
      near.disconnect();
      far.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", back);
      stop?.();
      setReady(false);
    };
  }, [controls, load, flat]);

  return { canvas, ready };
}
