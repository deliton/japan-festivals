import { cache } from "react";
import { fillCells } from "@/components/event/fill";
import type { CardEvent } from "@/components/event/types";
import { all, database, first } from "@/lib/db";
import { listEvents } from "@/lib/queries";
import { score } from "@/lib/ranking";
import type { EventSummary, State } from "@/lib/types";
import { areaFilters } from "./area-filters";

const ALL = 100_000;

export function dataYear(today: string): number {
  const wanted = Number(today.slice(0, 4)) + Number(today.slice(5, 7) >= "10");
  const row = first<{ year: number | null }>(database(), "SELECT max(year) AS year FROM occurrence WHERE year <= ?", [
    wanted,
  ]);
  return row?.year ?? wanted;
}

const sortDay = ({ start_date, year, month }: EventSummary): string =>
  start_date ?? `${year}-${String(month ?? 99).padStart(2, "0")}-99`;

export const eventsIn = cache((code: string): EventSummary[] =>
  listEvents(database(), areaFilters(code), ALL).items.map((event) => ({
    ...event,
  })),
);

export function onlyInOtherYears<Listed extends Pick<EventSummary, "id" | "year">>(
  events: readonly Listed[],
  year: number,
): Listed[] {
  const inYear = new Set(events.filter((event) => event.year === year).map(({ id }) => id));
  const others = events.filter(({ id }) => !inYear.has(id));
  return [...new Map(others.map((event) => [event.id, event])).values()];
}

export function isAhead(event: EventSummary, today: string): boolean {
  if (event.state === "cancelled") return false;
  if (event.end_date) return event.end_date >= today;
  return event.month !== null && sortDay(event) >= today;
}

export function nextCards(events: readonly EventSummary[], today: string, order: "date" | "best"): CardEvent[] {
  const ahead = events.filter((event) => isAhead(event, today));
  if (order === "date") return fillCells(ahead);
  const ranked = ahead
    .map((event) => ({ event, value: score(event, today, []) }))
    .toSorted((a, b) => b.value - a.value);
  return fillCells(ranked.map(({ event }) => event));
}

export function stateTotals(year: number): Partial<Record<State, number>> {
  const rows = all<{ state: State; events: number }>(
    database(),
    "SELECT state, count(*) AS events FROM occurrence WHERE year = ? GROUP BY state",
    [year],
  );
  return Object.fromEntries(rows.map(({ state, events }) => [state, events]));
}
