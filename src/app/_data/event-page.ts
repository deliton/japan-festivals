import { cache } from "react";
import { isOver } from "@/components/event-page/dates";
import type { CardEvent } from "@/components/event/types";
import { todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { eventAt, eventDetail } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import type { EventDetail, EventSummary } from "@/lib/types";

const LIMIT = 4;
const RADIUS_KM = 15;

export const loadEvent = cache((address: string): EventDetail | null => {
  const id = eventAt(database(), address);
  return id === null ? null : eventDetail(database(), id, todayInJapan());
});

const around = ({ lat, lon, city_code }: EventSummary) =>
  lat === null || lon === null ? { city: city_code } : { near: { places: [{ lat, lon }], radiusKm: RADIUS_KM } };

export function sameDaysNearby(event: EventSummary, today: string): CardEvent[] {
  const { start_date: from, end_date: to, state } = event;
  if (!from || !to || state === "cancelled" || isOver(event, today)) return [];
  const { items } = rankEvents(
    database(),
    { from, to, states: ["confirmed", "expected", "uncertain"], undated: false, ...around(event) },
    { sort: "distance", today, limit: LIMIT + 1 },
  );
  return items.filter((other) => other.id !== event.id).slice(0, LIMIT);
}
