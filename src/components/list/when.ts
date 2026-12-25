import { addDays } from "@/lib/dates";
import { thisWeekend } from "../event/when";

export const WHENS = ["any", "today", "weekend", "month", "dates"] as const;
export type When = (typeof WHENS)[number];

interface Range {
  from?: string | undefined;
  to?: string | undefined;
}

const PRESETS = ["any", "today", "weekend", "month"] as const;

function monthEnd(day: string): string {
  return addDays(`${addDays(`${day.slice(0, 7)}-28`, 4).slice(0, 7)}-01`, -1);
}

export function rangeOf(when: (typeof PRESETS)[number], today: string): Range {
  if (when === "today") return { from: today, to: today };
  if (when === "weekend") return thisWeekend(today);
  if (when === "month") return { from: today, to: monthEnd(today) };
  return { from: undefined, to: undefined };
}

export function coversMonth({ from, to }: Range, today: string): boolean {
  if (!from || !to) return true;
  if (from === today && to > today && to === monthEnd(today)) return to !== thisWeekend(today).to;
  const first = from.endsWith("-01") ? from : addDays(monthEnd(from), 1);
  return monthEnd(first) <= to;
}

export function whenOf({ from, to }: Range, today: string): When {
  const same = PRESETS.find((when) => {
    const range = rangeOf(when, today);
    return range.from === from && range.to === to;
  });
  return same ?? "dates";
}
