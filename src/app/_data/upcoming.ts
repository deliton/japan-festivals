import type { CardEvent } from "@/components/event/types";
import { database } from "@/lib/db";
import { listEvents } from "@/lib/queries";
import { score } from "@/lib/ranking";
import { withImages } from "./cards";

const POOL = 200;
const CELLS = 8;

export function fillCells(events: readonly CardEvent[], cells = CELLS): CardEvent[] {
  let used = 0;
  return events.filter((event) => {
    const size = event.is_platinum ? 2 : 1;
    if (used + size > cells) return false;
    used += size;
    return true;
  });
}

export function upcoming(today: string): CardEvent[] {
  const pool = listEvents(
    database(),
    { from: today, undated: false, states: ["confirmed", "expected", "uncertain"] },
    POOL,
  ).items;
  const ranked = pool
    .map((event) => ({ event, value: score(event, today, 0) }))
    .toSorted((a, b) => b.value - a.value || a.event.id - b.event.id)
    .map(({ event }) => event);
  return withImages(fillCells(ranked));
}
