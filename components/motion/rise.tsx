"use client";

import { type ComponentProps, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

type Props = ComponentProps<"h2"> & { as?: "h2" | "h3" };

/** A headline that rises line by line out of the page, always level. */
export function Rise({ as: Tag = "h2", ...props }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useGSAP(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      const element = heading.current!;
      // Already on screen when the page loads: leave it, so it never flickers.
      if (element.getBoundingClientRect().top < innerHeight * 0.9) return;
      // A fast thumb would catch lines cut in half, so phones get a plain fade.
      if (innerWidth < 768) {
        gsap.from(element, {
          y: 12,
          opacity: 0,
          duration: 0.7,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: element, start: "top 92%", once: true },
        });
        return;
      }
      const split = SplitText.create(element, {
        type: "lines",
        mask: "lines",
        linesClass: "rise-line",
        autoSplit: true,
        onSplit: ({ lines }) =>
          gsap.from(lines, {
            yPercent: 140,
            duration: 1.15,
            ease: "expo.out",
            stagger: 0.09,
            scrollTrigger: { trigger: element, start: "top 86%", once: true },
            onComplete: () => split.revert(),
          }),
      });
      return () => split.revert();
    });
  });
  return <Tag ref={heading} {...props} />;
}
