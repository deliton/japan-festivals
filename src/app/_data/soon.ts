import { cache } from "react";
import type { StateCount } from "@/components/areas/year";
import { fillCells } from "@/components/event/fill";
import type { CardEvent } from "@/components/event/types";
import { type Days, type Period, type Turns, turnsAt } from "@/components/soon/days";
import { addDays, todayInJapan } from "@/lib/dates";
import { all, database } from "@/lib/db";
import { countEvents, type Filters } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import type { State } from "@/lib/types";
import { areaFilters, areasAround, kindOf } from "./area-filters";
import type { Area } from "./area-tree";
import { coveredCities, coveredPrefectures, findRegion, regions } from "./areas";

const ENOUGH_IN_A_CITY = 3;
const MOST_ROWS = 200;
const MOST_ROWS_IN_JAPAN = 100;
const NEXT_ROWS = 12;
const DATED: State[] = ["confirmed", "expected", "uncertain", "cancelled"];
const HELD: State[] = ["confirmed", "expected", "uncertain"];
const LIKELY: State[] = ["confirmed", "expected"];

type Named = Pick<Area, "code" | "name_ja" | "name_en" | "path" | "events">;

export const soonPath = (path: string, period: Period): string => `${path}/this-${period}`;

function found(filters: Filters, code: string | null, sort: "date" | "best", limit: number) {
  const wanted = { ...filters, ...areaFilters(code), undated: false };
  const { items, total } = rankEvents(database(), wanted, { sort, today: filters.from ?? "", limit });
  return { total, events: items.map((event): CardEvent => ({ ...event })) };
}

function nearestOnes(from: string, code: string | null): CardEvent[] {
  const [first] = found({ from, states: HELD }, code, "date", 1).events;
  const [likely] = found({ from, states: LIKELY }, code, "date", 1).events;
  if (!first) return [];
  return likely && likely.occurrence_id !== first.occurrence_id ? [first, likely] : [first];
}

const statesIn = (days: Days, code: string | null): StateCount[] =>
  DATED.map((state) => ({
    state,
    events: countEvents(database(), { ...days, ...areaFilters(code), states: [state], undated: false }),
  })).filter(({ events }) => events > 0);

const startOf = ({ start_date }: CardEvent): string => start_date ?? "";

function rowsIn(days: Days, code: string | null): { total: number; events: CardEvent[] } {
  const most = code === null ? MOST_ROWS_IN_JAPAN : MOST_ROWS;
  const byDate = found({ ...days, states: DATED }, code, "date", most);
  if (byDate.total <= most) return byDate;
  const { events } = found({ ...days, states: HELD }, code, "best", most);
  return { total: byDate.total, events: events.toSorted((a, b) => startOf(a).localeCompare(startOf(b))) };
}

export interface Soon extends Turns {
  today: string;
  before: CardEvent[];
  states: StateCount[];
  total: number;
  events: CardEvent[];
  cards: CardEvent[];
  nearest: CardEvent[];
  following: CardEvent[];
  followingTotal: number;
  later: CardEvent[];
  undated: number;
}

export function soonOn(period: Period, code: string | null, today: string): Soon {
  const turns = turnsAt(period, today);
  const { now, next } = turns;
  const { events, total } = rowsIn(now, code);
  const following = found({ ...next, states: DATED }, code, "date", NEXT_ROWS);
  const isEmpty = events.every(({ state }) => state === "cancelled");
  const eve = addDays(now.from, -1);
  return {
    ...turns,
    today,
    before: eve < today ? [] : found({ from: today, to: eve, states: DATED }, code, "date", MOST_ROWS).events,
    states: statesIn(now, code),
    total,
    events,
    cards: fillCells(found({ ...now, states: HELD }, code, "best", MOST_ROWS).events),
    nearest: isEmpty ? nearestOnes(today, code) : [],
    following: following.events,
    followingTotal: following.total,
    later: isEmpty ? fillCells(found({ from: addDays(next.to, 1), states: HELD }, code, "date", 8).events) : [],
    undated: countEvents(database(), { ...now, ...areaFilters(code), states: ["month_only"] }),
  };
}

export const soonIn = cache((period: Period, code: string | null): Soon => soonOn(period, code, todayInJapan()));

function countsIn({ from, to }: Days, states: readonly State[]): Map<string, number> {
  const rows = all<{ code: string; events: number }>(
    database(),
    `SELECT coalesce(parent_code, code) AS code, count(*) AS events
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id
     JOIN municipality ON code = municipality_code
     WHERE start_date <= ? AND end_date >= ? AND state IN (SELECT value FROM json_each(?)) GROUP BY 1`,
    [to, from, JSON.stringify(states)],
  );
  const counts = new Map<string, number>();
  for (const { code, events } of rows) {
    for (const area of [code, ...areasAround(code)]) counts.set(area, (counts.get(area) ?? 0) + events);
  }
  return counts;
}

function areasInside(code: string | null): Named[] {
  if (code === null) return coveredPrefectures();
  return findRegion(code)?.prefectures ?? coveredCities().filter((city) => city.code.startsWith(code));
}

function withCounts(areas: readonly Named[], days: Days, period: Period): Named[] {
  const counts = countsIn(days, DATED);
  return areas.map(({ code, name_ja, name_en, path }) => ({
    code,
    name_ja,
    name_en,
    path: soonPath(path, period),
    events: counts.get(code) ?? 0,
  }));
}

export const soonAreas = (inside: string | null, days: Days, period: Period): Named[] =>
  withCounts(areasInside(inside), days, period);

export const soonRegions = (days: Days, period: Period): Named[] => withCounts(regions(), days, period);

function searched(period: Period, today: string): (code: string | null) => boolean {
  const counts = countsIn({ from: today, to: turnsAt(period, today).next.to }, HELD);
  return (code) => {
    if (code === null) return counts.size > 0;
    return (counts.get(code) ?? 0) >= (kindOf(code) === "city" ? ENOUGH_IN_A_CITY : 1);
  };
}

export const isForSearch = (code: string | null, period: Period, today: string): boolean =>
  searched(period, today)(code);

export function soonPaths(period: Period, today: string): string[] {
  const areas = [{ code: null, path: "" }, ...regions(), ...coveredPrefectures(), ...coveredCities()];
  const isWanted = searched(period, today);
  return areas.filter(({ code }) => isWanted(code)).map(({ path }) => soonPath(path, period));
}
