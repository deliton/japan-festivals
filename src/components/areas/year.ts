import { type Lang, MONTHS_EN } from "@/lib/dates";
import { type EventSummary, type State, STATES } from "@/lib/types";
import { shortWhen } from "../event/when";

export interface YearPlan {
  months: EventSummary[][];
  unknown: EventSummary[];
}

export function monthName(month: number, lang: Lang, short = false): string {
  if (lang === "ja") return `${month}月`;
  const name = MONTHS_EN[month - 1] ?? "";
  return short ? name.slice(0, 3) : name;
}

function monthOf(event: EventSummary): number | null {
  return event.start_date ? Number(event.start_date.slice(5, 7)) : event.month;
}

export function planYear(events: readonly EventSummary[]): YearPlan {
  const plan: YearPlan = { months: Array.from({ length: 12 }, () => []), unknown: [] };
  for (const event of events) {
    const month = monthOf(event);
    (month ? (plan.months[month - 1] ?? plan.unknown) : plan.unknown).push(event);
  }
  return plan;
}

export function busiestMonth(counts: readonly number[]): { month: number; events: number } | null {
  const events = Math.max(0, ...counts);
  const month = counts.indexOf(events);
  return events > 1 && counts.lastIndexOf(events) === month ? { month: month + 1, events } : null;
}

export interface StateCount {
  state: State;
  events: number;
}

export function countStates(events: readonly EventSummary[]): StateCount[] {
  return STATES.map((state) => ({ state, events: events.filter((event) => event.state === state).length })).filter(
    (item) => item.events > 0,
  );
}

export function rowWhen(event: EventSummary, lang: Lang): string {
  if (event.start_date) return shortWhen(event, lang, event.start_date);
  return event.month ? monthName(event.month, lang) : shortWhen(event, lang, "");
}
