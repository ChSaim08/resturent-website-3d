"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useJourney } from "@/components/three/use-journey";
import { useScene } from "@/components/three/use-scene";
import type { OpeningControls } from "@/lib/three/opening-scene";
import { OpeningStill } from "./opening-still";

const loadScene = () => import("@/lib/three/opening-scene").then((module) => module.openingScene);

/** A still of the rooftop appears at once. The moving one takes over when it is ready. */
export function OpeningStage({ children }: { children: ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const controls = useRef<OpeningControls>({ progress: 0, pointerX: 0, pointerY: 0, stripHeight: 0 });
  useEffect(() => {
    // The headline waits for the camera, which trails a fast scroll.
    controls.current.onTravel = (at) => track.current?.style.setProperty("--reached", at.toFixed(4));
  }, []);
  const { canvas, ready } = useScene(controls, loadScene);
  useJourney(track, controls, (progress) => {
    controls.current.stripHeight = strip.current!.offsetHeight;
    track.current!.style.setProperty("--flight", progress.toFixed(4));
    // Phones let the city show behind the header while the camera flies.
    track.current!.dataset.tone =
      innerWidth >= 768 ? (progress > 0.12 ? "marigold" : "sky") : progress > 0.88 ? "marigold" : progress > 0.3 ? "flight" : "dawn";
  });

  return (
    <section ref={track} className="opening" data-tone="sky" data-live={ready || undefined} aria-labelledby="shaam">
      <div className="opening-frame">
        <h1 id="shaam" className="sr-only">Shaam</h1>
        <OpeningStill />
        <canvas ref={canvas} aria-hidden className="scene-canvas" />
        <div ref={strip} className="opening-strip">
          {children}
        </div>
        <div className="opening-finale">
          <p lang="ur" dir="rtl" className="urdu text-[2.1rem] leading-none md:text-[3rem]">
            پہلا نوالہ
          </p>
          <h2 id="first-bites" className="display mt-1 text-[clamp(3rem,6.6vw,7rem)] leading-[0.9] font-medium text-balance">
            Order the lamb chops first.
          </h2>
        </div>
      </div>
    </section>
  );
}
