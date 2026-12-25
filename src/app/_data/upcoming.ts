import type { CardEvent } from "@/components/event/types";
import { database } from "@/lib/db";
import { rankEvents } from "@/lib/ranked";

const SHOWN = 7;

export function upcoming(today: string): CardEvent[] {
  const { items } = rankEvents(
    database(),
    { from: today, undated: false, states: ["confirmed", "expected", "uncertain"] },
    { sort: "best", today, limit: SHOWN },
  );
  return items.toSorted((a, b) => (a.start_date ?? "").localeCompare(b.start_date ?? ""));
}
