import type { CardEvent } from "@/components/event/types";
import { database } from "@/lib/db";
import { rankEvents } from "@/lib/ranked";
import { byListDay } from "@/lib/ranking";

const SHOWN = 7;

export function upcoming(today: string): CardEvent[] {
  const { items } = rankEvents(
    database(),
    { from: today, undated: false, states: ["confirmed", "expected", "uncertain"] },
    { sort: "best", today, limit: SHOWN },
  );
  return items.toSorted(byListDay(today));
}
