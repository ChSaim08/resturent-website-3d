"use client";

import { useRef } from "react";
import { useJourney } from "@/components/three/use-journey";
import { useScene } from "@/components/three/use-scene";
import type { WordControls } from "@/lib/three/word-scene";

const loadScene = () => import("@/lib/three/word-scene").then((module) => module.wordScene);

export function StoryWord() {
  const box = useRef<HTMLDivElement>(null);
  const controls = useRef<WordControls>({ progress: 0, pointerX: 0, pointerY: 0 });
  const { canvas, ready } = useScene(controls, loadScene);
  // The box is shorter than the screen, so turn with plain scrolling instead of a track.
  useJourney(box, controls, () => {
    controls.current.progress = Math.min(1, scrollY / innerHeight);
  });
  return (
    <div ref={box} data-live={ready || undefined} className="story-urdu-box">
      <canvas ref={canvas} aria-hidden className="scene-canvas" />
      <p lang="ur" dir="rtl" className="urdu story-urdu scene-drawing">
        شام
      </p>
    </div>
  );
}
