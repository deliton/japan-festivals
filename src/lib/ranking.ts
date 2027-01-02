import { addDays, daysBetween } from "./dates";
import { isOver } from "./edition";
import { distanceKm, type Point } from "./geo";
import type { Dated, EventSummary, Rank, Scale, State } from "./types";

interface Size {
  days: number;
  reachKm: number;
}

const SCALE: Record<Scale, Size> = {
  neighbourhood: { days: 45, reachKm: 5 },
  regional: { days: 34, reachKm: 12 },
  national: { days: 28, reachKm: 30 },
};
const RANK: Record<Rank, Size> = {
  1: { days: 22, reachKm: 20 },
  2: { days: 10, reachKm: 40 },
  3: { days: 0, reachKm: 60 },
};
const DOUBT: Record<State, number> = { confirmed: 0, expected: 3, uncertain: 10, month_only: 14, cancelled: 0 };
const DOUBLING = 14;
const OTHER_PLACE = 4;
const UNKNOWN_KM = 500;
const MOST_LEFT = 14;
const NO_DAY = 365;
const LAST = -1000;

export type Rankable = Pick<EventSummary, "state" | "scale" | "tier" | "start_date" | "end_date" | "month" | "year">;

export const distancesTo = ({ lat, lon }: Pick<EventSummary, "lat" | "lon">, places: readonly Point[]): number[] =>
  places.map((place) => (lat === null || lon === null ? UNKNOWN_KM : distanceKm(place, { lat, lon })));

function monthEnd(year: number, month: number): string {
  const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
  return addDays(`${next}-01`, -1);
}

function waitOf(event: Rankable, today: string): number {
  const { start_date: start, end_date: end, year, month } = event;
  if (isOver(event, today)) return NO_DAY;
  if (start && end)
    return start >= today ? daysBetween(today, start) : Math.min(MOST_LEFT, daysBetween(today, end) / 2);
  return month === null ? NO_DAY : Math.max(0, daysBetween(today, monthEnd(year, month)));
}

export function score(event: Rankable, today: string, distances: readonly number[]): number {
  if (event.state === "cancelled") return LAST;
  const { days, reachKm } = event.tier ? RANK[event.tier] : SCALE[event.scale];
  const ways = distances.map((km, index) => DOUBLING * Math.log2(1 + km / reachKm) + (index === 0 ? 0 : OTHER_PLACE));
  const far = ways.length > 0 ? Math.min(...ways) : 0;
  return -(waitOf(event, today) + days + far + DOUBT[event.state]);
}

export function listDay({ start_date, end_date, year, month }: Dated, today: string): string {
  if (start_date && end_date) return start_date >= today ? start_date : end_date;
  return `${year}-${String(month ?? 99).padStart(2, "0")}-99`;
}

export const byListDay =
  (today: string) =>
  (a: Dated, b: Dated): number =>
    listDay(a, today).localeCompare(listDay(b, today));
