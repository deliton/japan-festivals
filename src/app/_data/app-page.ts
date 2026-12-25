import type { Venue } from "@/components/app-page/lights";
import { EXAMPLE_PLACES } from "@/components/app-page/screens";
import type { StateExample } from "@/components/app-page/sure-stop";
import type { CardEvent } from "@/components/event/types";
import { addDays } from "@/lib/dates";
import { all, database } from "@/lib/db";
import { eventDetail, listEvents } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import type { EventSummary, State } from "@/lib/types";

const POOL = 200;
const SHOWN_STATES: readonly State[] = ["confirmed", "expected", "uncertain", "month_only"];

const pool = (today: string): EventSummary[] =>
  listEvents(database(), { from: today, to: addDays(today, 365) }, POOL).items;

export function nearExamples(today: string, limit: number): CardEvent[] {
  const filters = { from: today, to: addDays(today, 365), undated: false, near: { places: [...EXAMPLE_PLACES] } };
  return rankEvents(database(), filters, { sort: "best", today, limit }).items;
}

export function stateExamples(today: string): StateExample[] {
  const events = pool(today);
  return SHOWN_STATES.flatMap((state) => {
    const found = events.find((event) => event.state === state);
    if (!found) return [];
    const rule = eventDetail(database(), found.id, today)?.rule ?? null;
    return [{ event: found, rule }];
  });
}

export function liveliestMonth(today: string): string {
  const [row] = all<{ month: string }>(
    database(),
    `SELECT substr(start_date, 1, 7) AS month FROM occurrence
     WHERE start_date >= ? AND start_date <= ? AND state != 'cancelled'
     GROUP BY 1 ORDER BY count(*) DESC, 1 LIMIT 1`,
    [today, addDays(today, 365)],
  );
  return row?.month ?? today.slice(0, 7);
}

export function kobeVenues(): Venue[] {
  return all<Venue>(
    database(),
    `SELECT lat, lon, count(*) AS events FROM event JOIN place ON place.id = place_id
     WHERE lat IS NOT NULL AND municipality_code BETWEEN '28100' AND '28199' GROUP BY lat, lon ORDER BY events, lat`,
  ).map((venue) => ({ ...venue }));
}

export function pickedInKobe(today: string): CardEvent | null {
  const found = pool(today).find(
    (event) => event.state === "confirmed" && event.lat !== null && event.city_code.startsWith("281"),
  );
  return found ? { ...found } : null;
}
