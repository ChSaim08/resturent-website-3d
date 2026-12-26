"use client";

import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PageLink } from "./page-link";
import { ReserveButton, useReserveIsOpen } from "@/components/reserve/reserve-provider";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="phone-bar-icon">
      {children}
    </svg>
  );
}

// Shapes from Lucide (ISC licence, see CREDITS.md).
const links = [
  {
    href: "/",
    label: "Home",
    icon: <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  },
  {
    href: "/menu",
    label: "Menu",
    icon: <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />,
  },
  {
    href: "/visit",
    label: "Find us",
    icon: (
      <>
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),
  },
];

const reserve = {
  label: "Reserve",
  icon: <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 16l2 2 4-4" />,
};
const tabs = [...links, reserve];
const last = tabs.length - 1;

/** How far a finger moves before a press becomes a drag. */
const SLOP = 6;

type Hold = { id: number; startX: number; offset: number; dragging: boolean; over: number };

/**
 * Four tabs under the thumb. The yellow mark sits on the one you are looking at.
 * Tap a tab, or slide the mark along and let go on the one you want.
 */
export function PhoneBar() {
  const path = usePathname();
  const reserving = useReserveIsOpen();
  const page = links.findIndex(({ href }) => href === path);

  // The tab just chosen keeps the mark while its page is on the way.
  const [goal, setGoal] = useState<{ tab: number; from: string } | null>(null);
  if (goal && goal.from !== path) setGoal(null);
  const tab = reserving ? last : goal ? goal.tab : page;

  const bar = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const hold = useRef<Hold | null>(null);
  const slid = useRef(false);

  /** Where a finger is along the row, counted in tabs. The middle of the first tab is 0. */
  function along(clientX: number) {
    const { left, width } = row.current!.getBoundingClientRect();
    return ((clientX - left) / width) * tabs.length - 0.5;
  }

  function aim(over: number) {
    row.current!.querySelectorAll<HTMLElement>(".phone-bar-ink > span").forEach((face, index) => {
      face.toggleAttribute("data-over", index === over);
    });
  }

  function letGo() {
    hold.current = null;
    bar.current!.removeAttribute("data-hold");
    aim(-1);
  }

  function onPointerDown(event: PointerEvent) {
    if (hold.current || event.button !== 0) return;
    slid.current = false;
    const at = along(event.clientX);
    const onMark = Math.round(at) === tab;
    hold.current = { id: event.pointerId, startX: event.clientX, offset: onMark ? tab - at : 0, dragging: false, over: tab };
    if (onMark) bar.current!.dataset.hold = "press";
  }

  function onPointerMove(event: PointerEvent) {
    const held = hold.current;
    if (held?.id !== event.pointerId) return;
    if (!held.dragging) {
      if (Math.abs(event.clientX - held.startX) < SLOP) return;
      held.dragging = true;
      slid.current = true;
      bar.current!.setPointerCapture(event.pointerId);
      bar.current!.dataset.hold = "drag";
    }
    const at = Math.min(last, Math.max(0, along(event.clientX) + held.offset));
    bar.current!.style.setProperty("--drag", at.toFixed(3));
    const over = Math.round(at);
    if (over === held.over) return;
    held.over = over;
    aim(over);
    navigator.vibrate?.(8);
  }

  function onPointerUp(event: PointerEvent) {
    const held = hold.current;
    if (held?.id !== event.pointerId) return;
    letGo();
    if (!held.dragging || held.over === tab) return;
    // Pressing the real tab keeps one way in: the same page change, the same booking panel.
    row.current!.querySelectorAll<HTMLElement>(".phone-bar-link")[held.over].click();
  }

  function onPointerCancel(event: PointerEvent) {
    if (hold.current?.id === event.pointerId) letGo();
  }

  /** A mouse also "clicks" where a drag ends. Clicks from the keyboard, or from us, have no detail. */
  function onClickCapture(event: MouseEvent) {
    if (!slid.current || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function choose(event: MouseEvent, index: number) {
    if (index !== page && !event.metaKey && !event.ctrlKey && !event.shiftKey) setGoal({ tab: index, from: path });
  }

  return (
    <nav
      ref={bar}
      aria-label="Quick links"
      className="phone-bar"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={(event) => {
        if (!hold.current?.dragging) onPointerCancel(event);
      }}
      onClickCapture={onClickCapture}
      // Holding a link would open the browser's own menu in the middle of a drag.
      onContextMenu={(event) => {
        if (hold.current) event.preventDefault();
      }}
    >
      <div ref={row} className="phone-bar-row" style={{ "--tab": Math.max(tab, 0) } as CSSProperties}>
        {links.map(({ href, label, icon }, index) => (
          <PageLink
            key={href}
            href={href}
            draggable={false}
            onClick={(event) => choose(event, index)}
            aria-current={index === page ? "page" : undefined}
            data-on={index === tab || undefined}
            className="phone-bar-link"
          >
            <Icon>{icon}</Icon>
            {label}
          </PageLink>
        ))}
        <ReserveButton data-on={tab === last || undefined} className="phone-bar-link">
          <Icon>{reserve.icon}</Icon>
          {reserve.label}
        </ReserveButton>
        {/* The same row in dark on yellow, cut to the shape of the mark. Tabs change colour exactly where it covers them. */}
        <div aria-hidden className="phone-bar-ink" data-off={tab < 0 || undefined}>
          {tabs.map(({ label, icon }) => (
            <span key={label}>
              <Icon>{icon}</Icon>
              {label}
            </span>
          ))}
        </div>
      </div>
    </nav>
  );
}
