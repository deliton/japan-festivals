import type { DayCount } from "@/components/calendar/types";
import { addDays } from "@/lib/dates";
import { distanceKm, type Point } from "@/lib/geo";
import { tierOfItsDays } from "@/lib/rank";
import { type EventSummary, GOLD, type Tier } from "@/lib/types";

export type Span = Pick<
  EventSummary,
  "start_date" | "end_date" | "year" | "month" | "state" | "has_fireworks" | "tier" | "city_code" | "lat" | "lon"
>;

type Dated = Span & { start_date: string; end_date: string };

export type Scope =
  | { kind: "all" }
  | { kind: "near"; points: readonly Point[]; radiusKm: number }
  | { kind: "area"; codes: ReadonlySet<string>; name_ja: string; name_en: string };

const isLit = (span: Span): span is Dated =>
  span.start_date !== null && span.end_date !== null && span.state !== "cancelled";

const later = (a: string, b: string) => (a > b ? a : b);
const earlier = (a: string, b: string) => (a < b ? a : b);

const undatedMonth = ({ state, year, month }: Span): string | null =>
  state === "month_only" && month ? `${year}-${String(month).padStart(2, "0")}` : null;

const lastDay = (month: string) => addDays(`${addMonths(month, 1)}-01`, -1);

export const monthBounds = (month: string) => ({ from: `${month}-01`, to: lastDay(month) });

export function addMonths(month: string, count: number): string {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + count;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

export function nearest(place: Pick<Span, "lat" | "lon">, points: readonly Point[]): number | null {
  const { lat, lon } = place;
  if (lat === null || lon === null || points.length === 0) return null;
  return Math.min(...points.map((point) => distanceKm(point, { lat, lon })));
}

export function inScope(span: Span, scope: Scope): boolean {
  if (scope.kind === "all") return true;
  if (scope.kind === "area") return scope.codes.has(span.city_code);
  if (span.tier === GOLD) return true;
  const km = nearest(span, scope.points);
  return km !== null && km <= scope.radiusKm;
}

function addTo(days: Map<string, DayCount>, date: string, span: Span, tier: Tier) {
  const count = days.get(date) ?? { date, total: 0, fireworks: 0, confirmed: 0, uncertain: 0, tier: 0 };
  count.total += 1;
  count.fireworks += span.has_fireworks;
  if (tier > count.tier) count.tier = tier;
  count.confirmed += Number(span.state === "confirmed");
  count.uncertain += Number(span.state === "uncertain");
  days.set(date, count);
}

export function countSpans(spans: readonly Span[], from: string, to: string): Map<string, DayCount> {
  const days = new Map<string, DayCount>();
  for (const span of spans.filter(isLit)) {
    const last = earlier(span.end_date, to);
    const tier = tierOfItsDays(span);
    for (let date = later(span.start_date, from); date <= last; date = addDays(date, 1)) addTo(days, date, span, tier);
  }
  return days;
}

export function spansOfMonth(spans: readonly Span[], month: string): Span[] {
  const { from, to } = monthBounds(month);
  return spans.filter((span) =>
    isLit(span) ? span.start_date <= to && span.end_date >= from : undatedMonth(span) === month,
  );
}

export function countYear(spans: readonly Span[], year: string): { month: string; total: number }[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = addMonths(`${year}-01`, index);
    return { month, total: spansOfMonth(spans, month).length };
  });
}

export function calendarRange(spans: readonly Span[], today: string): { first: string; last: string } {
  const current = today.slice(0, 7);
  const months = spans
    .flatMap((span) => [span.start_date?.slice(0, 7) ?? undatedMonth(span), span.end_date?.slice(0, 7)])
    .filter((month) => typeof month === "string");
  return { first: months.reduce(earlier, current), last: months.reduce(later, current) };
}

function monthsOf(span: Span): string[] {
  if (!isLit(span)) return [undatedMonth(span)].filter((month) => month !== null);
  const last = span.end_date.slice(0, 7);
  const months: string[] = [];
  for (let month = span.start_date.slice(0, 7); month <= last; month = addMonths(month, 1)) months.push(month);
  return months;
}

export const monthsWithEvents = (spans: readonly Span[]): string[] => [...new Set(spans.flatMap(monthsOf))].toSorted();

export function openingMonth(spans: readonly Span[], today: string): string {
  const current = today.slice(0, 7);
  const dated = spans.filter(isLit).filter((span) => span.end_date >= today);
  const undated = spans.map(undatedMonth).filter((month) => month !== null && month >= current);
  const months = [...dated.map((span) => later(span.start_date, today).slice(0, 7)), ...undated].filter(
    (month) => month !== null,
  );
  return months.length > 0 ? months.reduce(earlier) : current;
}

export function defaultDay(days: ReadonlyMap<string, DayCount>, month: string, today: string): string | null {
  const since = month < today.slice(0, 7) ? month : today;
  const open = [...days.keys()].filter((day) => day.startsWith(month) && day >= since);
  return open.length > 0 ? open.reduce(earlier) : null;
}

export function neighbours(
  spans: readonly Span[],
  day: string,
  floor: string,
): { previous: string | null; next: string | null } {
  const lit = spans.filter(isLit);
  const before = lit.filter((span) => span.start_date < day).map((span) => earlier(span.end_date, addDays(day, -1)));
  const after = lit.filter((span) => span.end_date > day).map((span) => later(span.start_date, addDays(day, 1)));
  const past = before.filter((date) => date >= floor);
  return {
    previous: past.length > 0 ? past.reduce(later) : null,
    next: after.length > 0 ? after.reduce(earlier) : null,
  };
}

export function rowsToShow<Row extends { km: number | null }>(
  ranked: readonly Row[],
  scope: Scope,
  most: number,
): { shown: Row[]; rest: number } {
  const isFar = ({ km }: Row) => scope.kind === "near" && (km === null || km > scope.radiusKm);
  const listed = ranked.filter((row) => !isFar(row));
  const first = new Set(listed.slice(0, most));
  return { shown: ranked.filter((row) => first.has(row) || isFar(row)), rest: listed.length - first.size };
}
