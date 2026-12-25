import type { Venue } from "@/components/app-page/lights";
import { EXAMPLE_PLACES } from "@/components/app-page/screens";
import type { StateExample } from "@/components/app-page/sure-stop";
import type { CardEvent } from "@/components/event/types";
import { addDays } from "@/lib/dates";
import { SUMMARY } from "@/lib/clauses";
import { all, database, first } from "@/lib/db";
import { eventDetail, listEvents } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import type { EventSummary, State } from "@/lib/types";

const MOST_LIGHTS = 40;
const SHOWN_STATES: readonly State[] = ["confirmed", "expected", "uncertain", "month_only"];

export function nearExamples(today: string, limit: number): CardEvent[] {
  const filters = { from: today, to: addDays(today, 365), undated: false, near: { places: [...EXAMPLE_PLACES] } };
  return rankEvents(database(), filters, { sort: "best", today, limit }).items;
}

export function stateExamples(today: string): StateExample[] {
  return SHOWN_STATES.flatMap((state) => {
    const [found] = listEvents(database(), { from: today, to: addDays(today, 365), states: [state] }, 1).items;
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

export function pickedInKobe(today: string): CardEvent | null {
  const found = first<EventSummary>(
    database(),
    `${SUMMARY} WHERE state = 'confirmed' AND start_date <= ? AND end_date >= ? AND lat IS NOT NULL
       AND municipality_code BETWEEN '28100' AND '28199'
     ORDER BY start_date, is_platinum DESC, event.id LIMIT 1`,
    [addDays(today, 365), today],
  );
  return found ? { ...found } : null;
}

export function kobeVenues(picked: Pick<EventSummary, "lat" | "lon"> | null): Venue[] {
  return all<Venue>(
    database(),
    `SELECT lat, lon, count(*) AS events FROM event JOIN place ON place.id = place_id
     WHERE lat IS NOT NULL AND municipality_code BETWEEN '28100' AND '28199'
     GROUP BY lat, lon ORDER BY lat IS ? AND lon IS ? DESC, events DESC, lat LIMIT ?`,
    [picked?.lat ?? null, picked?.lon ?? null, MOST_LIGHTS],
  )
    .map((venue) => ({ ...venue }))
    .toSorted((a, b) => a.events - b.events || a.lat - b.lat);
}
