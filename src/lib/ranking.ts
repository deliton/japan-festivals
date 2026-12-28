import { daysBetween } from "./dates";
import type { EventSummary, Rank, Scale, State } from "./types";

const REACH_KM: Record<Scale, number> = { neighbourhood: 8, regional: 25, national: 200 };
const FAME: Record<Scale, number> = { neighbourhood: 6, regional: 12, national: 20 };
const RANK_REACH_KM: Record<Rank, number> = { 1: 40, 2: 80, 3: 200 };
const RANK_FAME: Record<Rank, number> = { 1: 20, 2: 30, 3: 40 };
const CERTAINTY: Record<State, number> = {
  confirmed: 1,
  expected: 0.75,
  uncertain: 0.4,
  month_only: 0.15,
  cancelled: 0,
};
const HOME_WEIGHT = 1;
const OTHER_WEIGHT = 0.8;

export type Rankable = Pick<EventSummary, "state" | "scale" | "tier" | "start_date" | "end_date" | "month" | "year">;

const lastDay = ({ end_date, year, month }: Rankable) =>
  end_date ?? `${year}-${String(month ?? 12).padStart(2, "0")}-31`;

export function score(event: Rankable, today: string, distances: number[]): number {
  if (event.state === "cancelled") return 0;
  const reach = event.tier ? RANK_REACH_KM[event.tier] : REACH_KM[event.scale];
  const fame = event.tier ? RANK_FAME[event.tier] : FAME[event.scale];
  const day = event.start_date ?? (event.month ? `${event.year}-${String(event.month).padStart(2, "0")}-15` : null);
  const soon = day && lastDay(event) >= today ? 0.5 ** (Math.max(0, daysBetween(today, day)) / 14) : 0;
  const near = Math.max(
    0,
    ...distances.map((km, index) => (index === 0 ? HOME_WEIGHT : OTHER_WEIGHT) * 0.5 ** (km / reach)),
  );
  return 35 * soon + 35 * near + fame + 10 * CERTAINTY[event.state];
}
