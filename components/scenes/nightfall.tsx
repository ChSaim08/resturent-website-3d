"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { useJourney } from "@/components/three/use-journey";
import { useScene } from "@/components/three/use-scene";
import type { NightControls } from "@/lib/three/night-scene";

const loadScene = () => import("@/lib/three/night-scene").then((module) => module.nightScene);

const bulbs = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  // Points on the hanging wire below: a parabola from edge to edge.
  return { x: 40 + t * 1520, y: 60 + 4 * t * (1 - t) * 110 };
});

/** The gap before the last scene: we rise from the table, the city lights up and the moon appears. */
export function Nightfall() {
  const track = useRef<HTMLDivElement>(null);
  const controls = useRef<NightControls>({ progress: 0, pointerX: 0, pointerY: 0 });
  useEffect(() => {
    // The headline waits for the camera, which trails a fast scroll.
    controls.current.onTravel = (at) => track.current?.style.setProperty("--reached", at.toFixed(4));
  }, []);
  const { canvas, ready } = useScene(controls, loadScene);
  useJourney(track, controls, (progress) => {
    track.current!.style.setProperty("--flight", progress.toFixed(4));
    track.current!.dataset.tone = progress > 0.75 ? "midnight" : innerWidth < 768 && progress > 0.1 ? "flight" : "aubergine";
  });
  return (
    <div ref={track} data-tone="aubergine" data-live={ready || undefined} className="nightfall">
      <div className="nightfall-frame">
      <canvas ref={canvas} aria-hidden className="scene-canvas" />
      <div aria-hidden className="nightfall-drawing scene-drawing">
      <svg className="nightfall-moon" viewBox="0 0 100 100">
        <path d="M68 6A46 46 0 1 0 94 68 38 38 0 1 1 68 6Z" fill="#fbefc6" />
      </svg>
      <svg className="nightfall-wire" viewBox="0 0 1600 230" preserveAspectRatio="xMidYMid slice">
        <path d="M40 60Q800 280 1560 60" fill="none" stroke="#fbefc6" strokeOpacity="0.4" strokeWidth="2.5" />
        {bulbs.map(({ x, y }, i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M-5 0h10v12h-10z" fill="#fbefc6" fillOpacity="0.5" />
            <circle cy="24" r="14" fill="#5b3a5e" />
            <g className="nightfall-lit" style={{ "--i": i } as CSSProperties}>
              <circle cy="24" r="34" fill="#f5b83d" opacity="0.22" />
              <circle cy="24" r="14" fill="#f5b83d" />
            </g>
          </g>
        ))}
      </svg>
      </div>
      <div className="nightfall-finale">
        <p lang="ur" dir="rtl" className="urdu text-[2.1rem] leading-none md:text-[3rem]">
            چائے
          </p>
        <h2 id="last-orders" className="display mt-1 text-[clamp(3.6rem,9vw,9.5rem)] leading-[0.88] font-extrabold text-balance">
          Nobody is rushing you.
        </h2>
      </div>
      </div>
    </div>
  );
}
