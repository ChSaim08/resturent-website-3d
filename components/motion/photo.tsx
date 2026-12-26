"use client";

import { type ReactNode, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** A straight frame that opens upwards, with the picture inside moving a little slower than the page. */
export function Photo({ children, className = "" }: { children: ReactNode; className?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      const element = frame.current!;
      const inner = element.firstElementChild;
      gsap.fromTo(inner, { yPercent: -5, scale: 1.11 }, {
        yPercent: 5,
        scale: 1.11,
        ease: "none",
        scrollTrigger: { trigger: element, start: "top bottom", end: "bottom top", scrub: true },
      });
      if (element.getBoundingClientRect().top < innerHeight * 0.9) return;
      gsap.from(element, {
        clipPath: "inset(22% 0% 0% 0%)",
        opacity: 0,
        duration: 1.2,
        ease: "expo.out",
        clearProps: "clipPath,opacity",
        scrollTrigger: { trigger: element, start: "top 92%", once: true },
      });
    });
  });
  return (
    <div ref={frame} className={`photo ${className}`}>
      <div className="photo-inner">{children}</div>
    </div>
  );
}
