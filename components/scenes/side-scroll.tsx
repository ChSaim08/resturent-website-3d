"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * On computers, scrolling down moves the photos sideways. It drives the real
 * scroll position, so swiping, dragging and arrow keys keep working.
 * The query matches the one that makes the gallery sticky in globals.css.
 */
const PINNED =
  "(min-width: 768px) and (min-height: 600px) and (max-aspect-ratio: 23/10) and (prefers-reduced-motion: no-preference)";

export function SideScroll({ label, children }: { label: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const gallery = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add(PINNED, () => {
      ScrollTrigger.create({
        trigger: track.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: ({ progress }) => {
          const row = gallery.current!;
          row.scrollLeft = progress * (row.scrollWidth - row.clientWidth);
        },
      });
    });

    // Cards stand on a gentle curve, as if we were sitting inside the ring of the table.
    // The picture inside each one trails a little behind, which gives depth.
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const row = gallery.current!;
      const plates = [...row.children] as HTMLElement[];
      const prints = plates.map((plate) => plate.querySelector<HTMLElement>(".gallery-print")!);
      function bend() {
        const half = row.clientWidth / 2;
        // On a phone the next card must stay in view, so the ring is gentler.
        const narrow = row.clientWidth < 768;
        const middle = row.scrollLeft + half;
        plates.forEach((plate, i) => {
          const away = gsap.utils.clamp(-1.3, 1.3, (plate.offsetLeft - row.offsetLeft + plate.offsetWidth / 2 - middle) / half);
          plate.style.transform = `perspective(1300px) translateZ(${(-Math.abs(away) * (narrow ? 40 : 130)).toFixed(1)}px) rotateY(${(-away * (narrow ? 15 : 24)).toFixed(2)}deg)`;
          prints[i].style.transform = `translate3d(${(-away * 4.5).toFixed(3)}%, 0, 0) scale(1.14)`;
        });
      }
      bend();
      row.addEventListener("scroll", bend, { passive: true });
      addEventListener("resize", bend);
      return () => {
        row.removeEventListener("scroll", bend);
        removeEventListener("resize", bend);
        for (const one of [...plates, ...prints]) one.style.transform = "";
      };
    });
  });

  return (
    <div ref={track} className="gallery-track">
      <div ref={gallery} className="gallery" role="region" aria-label={label} tabIndex={0}>
        {children}
      </div>
    </div>
  );
}
