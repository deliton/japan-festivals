import { daysBetween } from "./dates";
import type { EventSummary, Scale, State } from "./types";

const REACH_KM: Record<Scale, number> = { neighbourhood: 8, regional: 25, national: 200 };
const FAME: Record<Scale, number> = { neighbourhood: 0.3, regional: 0.6, national: 1 };
const CERTAINTY: Record<State, number> = {
  confirmed: 1,
  expected: 0.75,
  uncertain: 0.4,
  month_only: 0.15,
  cancelled: 0,
};

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

export function score(event: EventSummary, today: string, km: number): number {
  if (event.state === "cancelled") return 0;
  const scale: Scale = event.is_platinum ? "national" : event.scale;
  const day = event.start_date ?? (event.month ? `${event.year}-${String(event.month).padStart(2, "0")}-15` : null);
  const soon = day ? 0.5 ** (Math.max(0, daysBetween(today, day)) / 14) : 0;
  const near = 0.5 ** (km / REACH_KM[scale]);
  return 35 * soon + 35 * near + 20 * FAME[scale] + 10 * CERTAINTY[event.state];
}
