"use client";

import { type CSSProperties, type ReactNode, useRef } from "react";
import { useJourney } from "./use-journey";
import { type StartScene, useScene } from "./use-scene";

type Controls = { progress: number; pointerX: number; pointerY: number };

type Props = {
  id?: string;
  /** Id of the headline that names this part of the page. */
  title: string;
  tone: "char" | "midnight";
  load: () => Promise<StartScene<Controls>>;
  /** Where each caption begins, as a share of the scroll. */
  beats: number[];
  children: ReactNode;
};

/** One continuous 3D shot, moved by scrolling. Without 3D it is a list of photos with text. */
export function Shot({ id, title, tone, load, beats, children }: Props) {
  const track = useRef<HTMLElement>(null);
  const controls = useRef<Controls>({ progress: 0, pointerX: 0, pointerY: 0 });
  const { canvas, ready } = useScene(controls, load);
  useJourney(track, controls, (progress) => {
    track.current!.style.setProperty("--flight", progress.toFixed(4));
    track.current!.dataset.beat = String(beats.filter((start) => progress >= start).length);
  });
  return (
    <section
      ref={track}
      id={id}
      aria-labelledby={title}
      data-tone={tone}
      data-beat="0"
     
     
      data-live={ready || undefined}
      className="shot"
      style={{ "--ground": `var(--color-${tone})` } as CSSProperties}
    >
      <div className="shot-frame">
        <canvas ref={canvas} aria-hidden className="scene-canvas" />
        {children}
      </div>
    </section>
  );
}
