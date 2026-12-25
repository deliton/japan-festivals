import { cache } from "react";
import { isOver } from "@/components/event-page/dates";
import type { PageDetail } from "@/components/event-page/types";
import type { CardEvent } from "@/components/event/types";
import { todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { eventDetail, listEvents, nearEvents } from "@/lib/queries";
import type { EventSummary, State } from "@/lib/types";
import { withImages } from "./cards";

const LIMIT = 4;
const RADIUS_KM = 15;
const STATES: State[] = ["confirmed", "expected", "uncertain"];

export const loadEvent = cache((id: string): PageDetail | null =>
  /^\d{1,12}$/.test(id) ? eventDetail(database(), Number(id), todayInJapan()) : null,
);

function around(event: EventSummary, from: string, to: string, today: string): EventSummary[] {
  const filters = { from, to, states: STATES, undated: false };
  if (event.lat === null || event.lon === null)
    return listEvents(database(), { ...filters, city: event.city_code }, LIMIT + 1).items;
  const point = { lat: event.lat, lon: event.lon, radiusKm: RADIUS_KM };
  return nearEvents(database(), { ...filters, ...point, today, sort: "distance", limit: LIMIT + 1 });
}

export function sameDaysNearby(event: EventSummary, today: string): CardEvent[] {
  const { start_date, end_date, state } = event;
  if (!start_date || !end_date || state === "cancelled" || isOver(event, today)) return [];
  const others = around(event, start_date, end_date, today).filter((other) => other.id !== event.id);
  return withImages(others.slice(0, LIMIT));
}
