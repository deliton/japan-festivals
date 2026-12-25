import type { DayCount } from "@/components/calendar/types";
import { addDays } from "@/lib/dates";
import { all, database } from "@/lib/db";

interface Span {
  start_date: string;
  end_date: string;
  state: string;
  has_fireworks: number;
  is_platinum: number;
}

export function countDays(from: string, to: string, area = ""): Map<string, DayCount> {
  const spans = all<Span>(
    database(),
    `SELECT start_date, end_date, state, has_fireworks, is_platinum
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id
     WHERE start_date <= ? AND end_date >= ? AND state != 'cancelled' AND municipality_code GLOB ?`,
    [to, from, `${area}*`],
  );
  const days = new Map<string, DayCount>();
  for (const span of spans) {
    const last = span.end_date < to ? span.end_date : to;
    for (let date = span.start_date > from ? span.start_date : from; date <= last; date = addDays(date, 1)) {
      const count = days.get(date) ?? { date, total: 0, fireworks: 0, confirmed: 0, uncertain: 0, platinum: 0 };
      count.total += 1;
      count.fireworks += span.has_fireworks;
      count.platinum += span.is_platinum;
      count.confirmed += Number(span.state === "confirmed");
      count.uncertain += Number(span.state === "uncertain");
      days.set(date, count);
    }
  }
  return days;
}

export function nextMonthWithEvents(today: string): string {
  const [row] = all<{ start: string | null }>(
    database(),
    "SELECT min(max(start_date, ?)) AS start FROM occurrence WHERE end_date >= ? AND state != 'cancelled'",
    [today, today],
  );
  return (row?.start ?? today).slice(0, 7);
}
