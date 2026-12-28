import { daysBetween } from "./dates";
import type { Dated, EventDetail, Occurrence } from "./types";

const SAME_SEASON = 31;

export function lastDay({ start_date, end_date, month, year }: Dated): string | null {
  if (start_date && end_date) return end_date;
  return month === null ? null : `${year}-${String(month).padStart(2, "0")}-31`;
}

export function isOver(event: Dated, today: string): boolean {
  const last = lastDay(event);
  return last !== null && last < today;
}

function followsClosely(before: Occurrence | undefined, after: Occurrence | undefined): boolean {
  if (!before?.end_date || !after?.start_date) return false;
  return daysBetween(before.end_date, after.start_date) <= SAME_SEASON;
}

const byDay = (a: Occurrence, b: Occurrence): number => (lastDay(a) ?? "9").localeCompare(lastDay(b) ?? "9");

export function editionDays({ event, occurrences }: Pick<EventDetail, "event" | "occurrences">): Occurrence[] {
  const days = occurrences.toSorted(byDay);
  let from = days.findIndex(({ year }) => year === event.year);
  let to = days.findLastIndex(({ year }) => year === event.year);
  if (from < 0) return [];
  while (followsClosely(days[from - 1], days[from])) from -= 1;
  while (followsClosely(days[to], days[to + 1])) to += 1;
  return days.slice(from, to + 1).map((day) => ({ ...day }));
}

export function daysAhead(detail: Pick<EventDetail, "event" | "occurrences">, today: string): Occurrence[] {
  return editionDays(detail).filter((day) => !isOver(day, today));
}
