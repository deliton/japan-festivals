import type { CardEvent } from "@/components/event/types";
import { distanceKm, score } from "@/lib/ranking";
import type { EventSummary } from "@/lib/types";
import type { Sort } from "./address";

const OTHER_PLACES = 0.8;
const SHOWN_A_DAY = 3;

export interface Fold {
  date: string;
  total: number;
}

export type Folds = Readonly<Record<number, Fold>>;

function distances(event: EventSummary, near: readonly string[]): number[] {
  const { lat, lon } = event;
  if (lat === null || lon === null) return [];
  return near.map((point) => {
    const [placeLat = 0, placeLon = 0] = point.split(",").map(Number);
    return distanceKm(placeLat, placeLon, lat, lon);
  });
}

export function placed(event: EventSummary, near: readonly string[]): CardEvent {
  const every = distances(event, near);
  if (every.length === 0) return { ...event };
  const nearest = Math.min(...every);
  return { ...event, distance_km: Math.round(nearest * 10) / 10, near_index: every.indexOf(nearest) };
}

function value(event: EventSummary, near: readonly string[], today: string): number {
  if (near.length === 0) return score(event, today, 0);
  const every = distances(event, near);
  if (every.length === 0) return score(event, today, Infinity);
  return Math.max(...every.map((km, index) => score(event, today, km) * (index === 0 ? 1 : OTHER_PLACES)));
}

const dayOf = ({ start_date: start, year, month }: EventSummary) =>
  start ?? `${year}-${String(month ?? 12).padStart(2, "0")}-99`;

const UNKNOWN_KM = 100_000;
const kmOf = ({ distance_km: km }: CardEvent) => km ?? UNKNOWN_KM;

const byDate = (a: EventSummary, b: EventSummary) =>
  dayOf(a).localeCompare(dayOf(b)) || b.is_platinum - a.is_platinum || a.id - b.id;

export function sorted(events: readonly CardEvent[], sort: Sort, near: readonly string[], today: string): CardEvent[] {
  if (sort === "date") return [...events].toSorted(byDate);
  if (sort === "distance") {
    return [...events].toSorted((a, b) => kmOf(a) - kmOf(b) || byDate(a, b));
  }
  return events
    .map((event) => ({ event, points: value(event, near, today) }))
    .toSorted((a, b) => b.points - a.points || byDate(a.event, b.event))
    .map(({ event }) => event);
}

export function folded(events: readonly CardEvent[]): { kept: CardEvent[]; folds: Folds } {
  const days = new Map<string, { shown: number; last: number; total: number }>();
  const kept = events.filter((event) => {
    if (event.scale !== "neighbourhood" || event.is_platinum || !event.start_date) return true;
    const day = days.get(event.start_date) ?? { shown: 0, last: 0, total: 0 };
    days.set(event.start_date, day);
    if (day.shown === SHOWN_A_DAY) {
      day.total += 1;
      return false;
    }
    day.shown += 1;
    day.last = event.occurrence_id;
    return true;
  });
  const crowded = [...days].filter(([, day]) => day.total > 0);
  return { kept, folds: Object.fromEntries(crowded.map(([date, day]) => [day.last, { date, total: day.total }])) };
}
