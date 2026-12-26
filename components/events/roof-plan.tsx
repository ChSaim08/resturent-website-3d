"use client";

import { useEffect, useRef } from "react";
import { useJourney } from "@/components/three/use-journey";
import { useScene } from "@/components/three/use-scene";
import { arrange, MAX_GUESTS, PLAN } from "@/lib/seating";
import type { RoofControls } from "@/lib/three/roof-scene";

const { width: WIDTH, height: HEIGHT } = PLAN;
const loadScene = () => import("@/lib/three/roof-scene").then((module) => module.roofScene);

/** The rooftop as a 3D model, with a drawn plan where 3D is not available or not wanted. */
export function RoofPlan({ guests }: { guests: number }) {
  const box = useRef<HTMLDivElement>(null);
  const controls = useRef<RoofControls & { progress: number }>({ guests, progress: 0, pointerX: 0, pointerY: 0 });
  const { canvas, ready } = useScene(controls, loadScene);
  useJourney(box, controls);
  useEffect(() => {
    controls.current.guests = guests;
  }, [guests]);
  return (
    <div ref={box} data-live={ready || undefined} className="roof">
      <canvas ref={canvas} aria-hidden className="scene-canvas" />
      <RoofDrawing guests={guests} />
    </div>
  );
}

/** The rooftop from above. Guests slide to their new seats as the number changes. */
function RoofDrawing({ guests }: { guests: number }) {
  const { tables, seats } = arrange(guests);
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden className="roof-plan scene-drawing">
      <path d={`M4 4H${WIDTH - 4}V${HEIGHT - 4}H4z`} fill="#101b3d" stroke="#fbefc6" strokeWidth="5" strokeDasharray="14 7" />
      {Array.from({ length: 3 }, (_, i) => {
        const table = tables[i] ?? { x: WIDTH / 2, y: HEIGHT / 2, width: 0 };
        return (
          <rect
            key={i}
            className="roof-table"
            height="44"
            fill="#e8502a"
            style={{ transform: `translate(${table.x}px, ${table.y - 22}px)`, width: table.width }}
          />
        );
      })}
      {Array.from({ length: MAX_GUESTS }, (_, i) => {
        const seat = seats[i];
        return (
          <circle
            key={i}
            className="roof-seat"
            r="11"
            fill="#f5b83d"
            style={{ transform: `translate(${seat?.x ?? WIDTH / 2}px, ${seat?.y ?? HEIGHT + 30}px)`, opacity: seat ? 1 : 0 }}
          />
        );
      })}
    </svg>
  );
}
