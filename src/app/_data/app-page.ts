import type { Venue } from "@/components/app-page/lights";
import { EXAMPLE_PLACES } from "@/components/app-page/screens";
import type { StateExample } from "@/components/app-page/sure-stop";
import type { CardEvent } from "@/components/event/types";
import { addDays } from "@/lib/dates";
import { all, database } from "@/lib/db";
import { eventDetail, listEvents } from "@/lib/queries";
import { distanceKm, score } from "@/lib/ranking";
import type { EventSummary, State } from "@/lib/types";
import { withImages } from "./cards";

const POOL = 200;
const SHOWN_STATES: readonly State[] = ["confirmed", "expected", "uncertain", "month_only"];

const pool = (today: string): EventSummary[] =>
  listEvents(database(), { from: today, to: addDays(today, 365) }, POOL).items;

function nearest({ lat, lon }: EventSummary): { near_index: number; distance_km: number } | null {
  if (lat === null || lon === null) return null;
  const distances = EXAMPLE_PLACES.map((place) => distanceKm(place.lat, place.lon, lat, lon));
  const distance_km = Math.min(...distances);
  return { near_index: distances.indexOf(distance_km), distance_km };
}

export function nearExamples(today: string, limit: number): CardEvent[] {
  const ranked = pool(today)
    .flatMap((event) => {
      const near = event.start_date ? nearest(event) : null;
      return near ? [{ ...event, ...near }] : [];
    })
    .toSorted((a, b) => score(b, today, b.distance_km) - score(a, today, a.distance_km) || a.id - b.id);
  return withImages(ranked.slice(0, limit));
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
  return found ? (withImages([found])[0] ?? null) : null;
}
