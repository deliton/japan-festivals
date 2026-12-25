import type { CardEvent } from "./types";

const CELLS = 8;

export function fillCells(events: readonly CardEvent[]): CardEvent[] {
  let used = 0;
  return events.filter((event) => {
    const size = event.is_platinum ? 2 : 1;
    if (used + size > CELLS) return false;
    used += size;
    return true;
  });
}
