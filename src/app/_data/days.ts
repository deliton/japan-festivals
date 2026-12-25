import type { DayCount } from "@/components/calendar/types";
import { countDays } from "@/lib/days";
import { all, database } from "@/lib/db";
import { openingMonth, type Span } from "./spans";

let known: readonly Span[] | undefined;

export function everySpan(): readonly Span[] {
  known ??= all<Span>(
    database(),
    `SELECT start_date, end_date, year, month, state, has_fireworks, is_platinum, municipality_code AS city_code, lat, lon
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id`,
  );
  return known;
}

export const dayCounts = (from: string, to: string): Map<string, DayCount> =>
  new Map(countDays(database(), { from, to }).days.map((day) => [day.date, day]));

export const nextMonthWithEvents = (today: string): string =>
  openingMonth(
    everySpan().filter((span) => span.start_date),
    today,
  );
