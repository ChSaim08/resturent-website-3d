export const MAX_GUESTS = 60;
export const PLAN = { width: 640, height: 420 };
const PER_TABLE = 20;
const GAP = 52;

export const tablesFor = (guests: number) => Math.ceil(guests / PER_TABLE);

/** Seats the guests evenly at one, two or three long tables. */
export function arrange(guests: number) {
  const count = tablesFor(guests);
  const tables = Array.from({ length: count }, (_, i) => {
    const seats = Math.floor(guests / count) + (i < guests % count ? 1 : 0);
    const width = Math.ceil(seats / 2) * GAP;
    return { seats, width, x: (PLAN.width - width) / 2, y: ((i + 1) * PLAN.height) / (count + 1) };
  });
  const seats = tables.flatMap((table) =>
    Array.from({ length: table.seats }, (_, i) => ({
      x: table.x + GAP / 2 + Math.floor(i / 2) * GAP,
      y: table.y + (i % 2 ? 36 : -36),
    })),
  );
  return { tables, seats };
}
