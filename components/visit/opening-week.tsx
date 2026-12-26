"use client";

import { isClosed } from "@/lib/hours";
import { useLahoreDay } from "@/lib/use-lahore-day";

const week = [
  ["Tuesday to Sunday", "5:30 pm to midnight", true],
  ["Monday", "Closed", false],
] as const;

/** The two kinds of day, with today's one lit. */
export function OpeningWeek() {
  const today = useLahoreDay();
  return (
    <dl className="text-xl">
      {week.map(([days, hours, open]) => {
        const lit = today ? isClosed(today) !== open : false;
        return (
          <div key={days} data-today={lit || undefined} className="visit-day">
            <dt>{days}</dt>
            <dd>
              {hours}
              {lit && <span className="sr-only"> (today)</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
