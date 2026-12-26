"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useFlat } from "@/lib/page-state";

// Next keeps earlier pages mounted but hidden, so look for the one on show.
const shownMain = () => [...document.querySelectorAll<HTMLElement>("main")].find((main) => main.getClientRects().length > 0);

function focusMain() {
  const main = shownMain();
  if (!main) return;
  main.tabIndex = -1;
  main.focus({ preventScroll: true });
}

/** Keeps keyboard focus with the page you are on, and swaps the whole page between 3D and photos. */
export function PageKeeper() {
  const path = usePathname();
  const last = useRef(path);
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    focusMain();
  }, [path]);

  const flat = useFlat();
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.hasAttribute("data-flat") === flat) return;
    // The page changes height, so stay with the part being read.
    const reading = scrollY > 0 && [...(shownMain()?.children ?? [])].find((part) => part.getBoundingClientRect().bottom > innerHeight / 2);
    root.toggleAttribute("data-flat", flat);
    if (reading) reading.scrollIntoView({ behavior: "instant" });
  }, [flat]);

  return (
    <a
      href="#main"
      className="skip-link"
      onClick={(event) => {
        event.preventDefault();
        focusMain();
        shownMain()?.scrollIntoView({ behavior: "instant" });
      }}
    >
      Skip to content
    </a>
  );
}
