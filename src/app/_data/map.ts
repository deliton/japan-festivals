import { coversMonth } from "@/components/list/when";
import { type MapQuery, PERIODS, type Period, rangeOf } from "@/components/map/period";
import { type MapEvent, mapEvent } from "@/components/map/points";
import type { Lang } from "@/lib/dates";
import { database } from "@/lib/db";
import { rankOf } from "@/lib/rank";
import { countEvents, type Filters, listEvents } from "@/lib/queries";
import type { EventSummary, State } from "@/lib/types";

const SHOWN: State[] = ["confirmed", "expected", "uncertain", "month_only"];
const MOST = 20_000;

function filtersOf({ period, type, tier, area }: MapQuery, today: string): Filters {
  const range = rangeOf(period, today);
  const place = area?.length === 2 ? { prefecture: area } : { city: area };
  return { ...range, ...place, type, tier: rankOf(tier), states: SHOWN, undated: coversMonth(range, today) };
}

function nextEditions(query: MapQuery, today: string): EventSummary[] {
  const seen = new Set<number>();
  return listEvents(database(), filtersOf(query, today), MOST).items.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function shortestPeriod(query: Omit<MapQuery, "period">, today: string): Period {
  return PERIODS.find((period) => countEvents(database(), filtersOf({ ...query, period }, today)) > 0) ?? "all";
}

interface MapEvents {
  events: MapEvent[];
  total: number;
  unmapped: number;
  rest: number;
}

export function mapEventsFor(query: MapQuery, lang: Lang, today: string, limit = MOST): MapEvents {
  const all = nextEditions(query, today);
  const events = all.slice(0, limit).map((event) => mapEvent(event, lang, today));
  const listed = countEvents(database(), { ...filtersOf(query, today), states: undefined });
  return {
    events,
    total: all.length,
    unmapped: all.filter(({ lat }) => lat === null).length,
    rest: all.length > events.length ? listed - events.length : 0,
  };
}
