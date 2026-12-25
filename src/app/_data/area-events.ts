import { cache } from "react";
import type { CardEvent } from "@/components/event/types";
import { all, database, first } from "@/lib/db";
import { listEvents } from "@/lib/queries";
import { score } from "@/lib/ranking";
import type { EventSummary, State } from "@/lib/types";
import { withImages } from "./cards";
import { fillCells } from "./upcoming";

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

export const eventsIn = cache((codes: string): EventSummary[] =>
  codes
    .split(",")
    .filter(Boolean)
    .flatMap((city) => listEvents(database(), { city }, ALL).items)
    .map((event) => ({ ...event }))
    .toSorted((a, b) => sortDay(a).localeCompare(sortDay(b)) || b.is_platinum - a.is_platinum || a.id - b.id),
);

export function isAhead(event: EventSummary, today: string): boolean {
  if (event.state === "cancelled") return false;
  if (event.end_date) return event.end_date >= today;
  return event.month !== null && sortDay(event) >= today;
}

export function nextCards(events: readonly EventSummary[], today: string, order: "date" | "best"): CardEvent[] {
  const ahead = events.filter((event) => isAhead(event, today));
  if (order === "date") return withImages(fillCells(ahead));
  const ranked = ahead.map((event) => ({ event, value: score(event, today, 0) })).toSorted((a, b) => b.value - a.value);
  return withImages(fillCells(ranked.map(({ event }) => event)));
}

export function stateTotals(year: number): Partial<Record<State, number>> {
  const rows = all<{ state: State; events: number }>(
    database(),
    "SELECT state, count(*) AS events FROM occurrence WHERE year = ? GROUP BY state",
    [year],
  );
  return Object.fromEntries(rows.map(({ state, events }) => [state, events]));
}
