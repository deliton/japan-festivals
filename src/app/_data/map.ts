import { type MapQuery, PERIODS, type Period, rangeOf } from "@/components/map/period";
import { type MapEvent, mapEvent } from "@/components/map/points";
import type { Lang } from "@/lib/dates";
import { database } from "@/lib/db";
import { countEvents, type Filters, listEvents } from "@/lib/queries";
import type { EventSummary, EventType, State } from "@/lib/types";
import { withImages } from "./cards";

const SHOWN: State[] = ["confirmed", "expected", "uncertain", "month_only"];
const MOST = 20_000;

const filtersOf = ({ period, type }: MapQuery, today: string): Filters => ({
  ...rangeOf(period, today),
  type,
  states: SHOWN,
  undated: period !== "weekend",
});

function nextEditions(query: MapQuery, today: string): EventSummary[] {
  const seen = new Set<number>();
  return listEvents(database(), filtersOf(query, today), MOST).items.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function shortestPeriod(type: EventType | undefined, today: string): Period {
  return PERIODS.find((period) => countEvents(database(), filtersOf({ period, type }, today)) > 0) ?? "all";
}

interface MapEvents {
  events: MapEvent[];
  total: number;
  unmapped: number;
}

export function mapEventsFor(query: MapQuery, lang: Lang, today: string, limit = MOST): MapEvents {
  const all = nextEditions(query, today);
  return {
    events: withImages(all.slice(0, limit)).map((event) => mapEvent(event, lang, today)),
    total: all.length,
    unmapped: all.filter(({ lat }) => lat === null).length,
  };
}
