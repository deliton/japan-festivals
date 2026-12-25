import { fillCells } from "@/components/event/fill";
import type { CardEvent } from "@/components/event/types";
import { database } from "@/lib/db";
import { rankEvents } from "@/lib/ranked";

const POOL = 24;

export function upcoming(today: string): CardEvent[] {
  const { items } = rankEvents(
    database(),
    { from: today, undated: false, states: ["confirmed", "expected", "uncertain"] },
    { sort: "best", today, limit: POOL },
  );
  return fillCells(items);
}
