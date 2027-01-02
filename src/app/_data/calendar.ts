import type { CardEvent } from "@/components/event/types";
import type { CalendarMonth, ChosenDay, DayCount, RankedEvents } from "@/components/calendar/types";
import { isDate } from "@/lib/dates";
import { database } from "@/lib/db";
import { type Filters, listEvents } from "@/lib/queries";
import { rankOf } from "@/lib/rank";
import { distancesTo, score } from "@/lib/ranking";
import { type State, STATES } from "@/lib/types";
import { type Chosen, type SearchParams, single } from "./calendar-scope";
import { everySpan } from "./days";
import {
  addMonths,
  calendarRange,
  countSpans,
  countYear,
  defaultDay,
  inScope,
  monthBounds,
  nearest,
  neighbours,
  openingMonth,
  rowsToShow,
  type Span,
  spansOfMonth,
} from "./spans";

const ROWS = 5;
const POOL = 5000;

type Shown = Pick<Chosen, "scope" | "tier">;

function spansIn({ scope, tier }: Shown): Span[] {
  const lowest = rankOf(tier) ?? 0;
  return everySpan().filter((span) => span.tier >= lowest && inScope(span, scope));
}

export function openMonths(today: string): (month: string) => boolean {
  const { first, last } = calendarRange(everySpan(), today);
  return (month) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month >= first && month <= last;
}

function eventRows(filters: Filters, { scope, tier }: Shown, day: string): RankedEvents {
  const points = scope.kind === "near" ? scope.points : [];
  const inside = listEvents(database(), { ...filters, tier: rankOf(tier) }, POOL).items.filter((event) =>
    inScope(event, scope),
  );
  const ranked = inside
    .map((event) => {
      const km = nearest(event, points);
      return { event, km, value: score(event, day, distancesTo(event, points)) };
    })
    .toSorted((a, b) => b.value - a.value || a.event.id - b.event.id);
  const { shown, rest } = rowsToShow(ranked, scope, ROWS);
  const events = shown.map(({ event, km }): CardEvent => ({ ...event, distance_km: km }));
  const cancelled = inside.filter((event) => event.state === "cancelled").length;
  return { events, total: inside.length - cancelled, cancelled, rest };
}

function openDay(spans: readonly Span[], day: string, chosen: Shown, today: string): ChosenDay {
  return {
    date: day,
    ...neighbours(spans, day, `${calendarRange(everySpan(), today).first}-01`),
    ...eventRows({ from: day, to: day, undated: false }, chosen, day),
  };
}

function dayAfter(spans: readonly Span[], from: string, floor: string): DayCount | null {
  const { next } = neighbours(spans, from, floor);
  return next ? (countSpans(spans, next, next).get(next) ?? null) : null;
}

function askedDay(params: SearchParams): string | null {
  const day = single(params.day);
  return day && isDate(day) ? day : null;
}

export function monthToShow(chosen: Shown, params: SearchParams, today: string): string {
  const month = askedDay(params)?.slice(0, 7);
  return month && openMonths(today)(month) ? month : openingMonth(spansIn(chosen), today);
}

export function calendarMonth(month: string, chosen: Shown, params: SearchParams, today: string): CalendarMonth {
  const spans = spansIn(chosen);
  const bounds = monthBounds(month);
  const days = countSpans(spans, bounds.from, bounds.to);
  const asked = askedDay(params);
  const day = asked?.startsWith(month) ? asked : defaultDay(days, month, today);
  const open = openMonths(today);
  const around = [addMonths(month, -1), addMonths(month, 1)].map((item) => (open(item) ? item : null));
  return {
    month,
    previous: around[0] ?? null,
    next: around[1] ?? null,
    year: countYear(spans, month.slice(0, 4)).map((entry) => ({ ...entry, open: open(entry.month) })),
    days,
    total: spansOfMonth(spans, month).length,
    undated: eventRows({ ...bounds, states: ["month_only"] }, chosen, bounds.to),
    chosen: day ? openDay(spans, day, chosen, today) : null,
    upcoming: dayAfter(spans, day ?? bounds.to, bounds.from),
    empty: spans.length === 0,
  };
}

export function stateCounts(chosen: Shown, month: string): { state: State; count: number }[] {
  const spans = spansOfMonth(spansIn(chosen), month);
  return STATES.map((state) => ({ state, count: spans.filter((span) => span.state === state).length })).filter(
    ({ count }) => count > 0,
  );
}
