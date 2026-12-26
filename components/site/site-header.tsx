"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ReserveButton } from "@/components/reserve/reserve-provider";
import { Logo } from "./logo";
import { PageLink } from "./page-link";
import { pages } from "./pages";
import { PhoneMenu } from "./phone-menu";

/** The bar takes the colour of whichever [data-tone] scene is passing beneath it. */
function useTone(path: string) {
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    let queued = 0;
    function update() {
      queued = 0;
      const bar = header.current!;
      const line = bar.offsetHeight / 2;
      // Next keeps the previous page mounted but hidden, so only count scenes that are on show.
      const scene = [...document.querySelectorAll<HTMLElement>("[data-tone]:not(header)")]
        .filter((element) => element.getClientRects().length > 0)
        .findLast((element) => element.getBoundingClientRect().top <= line);
      let tone = scene?.dataset.tone ?? "sky";
      let clear = false;
      // Between two scenes the page itself fades, with no text in it, so the bar steps aside and shows the fade.
      if (scene?.dataset.to) {
        const { top, bottom, height } = scene.getBoundingClientRect();
        clear = top <= 0 && bottom >= bar.offsetHeight;
        if (line - top > height * 0.48 || bottom < bar.offsetHeight) tone = scene.dataset.to;
      }
      bar.dataset.tone = tone;
      bar.toggleAttribute("data-clear", clear);
      // What shows when a phone bounces past either end of the page.
      document.documentElement.style.backgroundColor = scrollY > innerHeight ? "var(--color-midnight)" : "";
      bar.toggleAttribute("data-top", scrollY < 24);
    }
    const queue = () => {
      queued ||= requestAnimationFrame(update);
    };
    update();
    // Once more after the page has settled at its own scroll position.
    queue();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(queued);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, [path]);
  return header;
}

export function SiteHeader() {
  const path = usePathname();
  const header = useTone(path);
  return (
    <header ref={header} data-tone="sky" data-top="" className="site-header">
      <PageLink href="/" aria-label="Shaam, home">
        <Logo />
      </PageLink>
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex items-center gap-6 text-base lg:gap-9 font-medium">
          {pages.map(({ href, label }) => (
            <li key={href}>
              <PageLink href={href} aria-current={path === href ? "page" : undefined} className="nav-link">
                {label}
              </PageLink>
            </li>
          ))}
          <li>
            <ReserveButton className="site-header-reserve">Reserve</ReserveButton>
          </li>
        </ul>
      </nav>
      <PhoneMenu />
    </header>
  );
}
