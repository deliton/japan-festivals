import { cache } from "react";
import type { CardEvent } from "@/components/event/types";
import { fillCells } from "@/components/event/fill";
import { type Days, type Weekends, weekendsAt } from "@/components/weekend/days";
import { addDays, todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { countEvents, type Filters } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import type { State } from "@/lib/types";
import type { Area } from "./area-tree";
import { coveredCities, coveredPrefectures } from "./areas";

const ENOUGH_FOR_SEARCH = 150;
const MOST = 1000;
const NEXT_ROWS = 12;
const DATED: State[] = ["confirmed", "expected", "uncertain", "cancelled"];
const HELD: State[] = ["confirmed", "expected", "uncertain"];
const LIKELY: State[] = ["confirmed", "expected"];

type Named = Pick<Area, "code" | "name_ja" | "name_en" | "path" | "events">;

export const isForSearch = ({ code, events }: Pick<Area, "code" | "events">): boolean =>
  code.length === 2 ? events > 0 : events >= ENOUGH_FOR_SEARCH;

export const weekendPath = (path: string): string => `${path}/this-weekend`;

const placeOf = (code: string | null): Filters =>
  code === null ? {} : code.length === 2 ? { prefecture: code } : { city: code };

function found(filters: Filters, code: string | null, sort: "date" | "best", limit = MOST): CardEvent[] {
  const wanted = { ...filters, ...placeOf(code), undated: false };
  return rankEvents(database(), wanted, { sort, today: filters.from ?? "", limit }).items.map((event) => ({
    ...event,
  }));
}

function nearestOnes(from: string, code: string | null): CardEvent[] {
  const [first] = found({ from, states: HELD }, code, "date", 1);
  const [likely] = found({ from, states: LIKELY }, code, "date", 1);
  if (!first) return [];
  return likely && likely.occurrence_id !== first.occurrence_id ? [first, likely] : [first];
}

export interface Weekend extends Weekends {
  today: string;
  before: CardEvent[];
  events: CardEvent[];
  cards: CardEvent[];
  nearest: CardEvent[];
  following: CardEvent[];
  followingTotal: number;
  later: CardEvent[];
  undated: number;
}

export function weekendOn(code: string | null, today: string): Weekend {
  const weekends = weekendsAt(today);
  const { now, next } = weekends;
  const events = found({ ...now, states: DATED }, code, "date");
  const following = found({ ...next, states: DATED }, code, "date");
  const isEmpty = events.every(({ state }) => state === "cancelled");
  return {
    ...weekends,
    today,
    before: now.from > today ? found({ from: today, to: addDays(now.from, -1), states: DATED }, code, "date") : [],
    events,
    cards: fillCells(found({ ...now, states: HELD }, code, "best")),
    nearest: isEmpty ? nearestOnes(today, code) : [],
    following: following.slice(0, NEXT_ROWS),
    followingTotal: following.length,
    later: isEmpty ? fillCells(found({ from: addDays(next.to, 1), states: HELD }, code, "date", 8)) : [],
    undated: countEvents(database(), { ...now, ...placeOf(code), states: ["month_only"] }),
  };
}

export const weekendIn = cache((code: string | null): Weekend => weekendOn(code, todayInJapan()));

export function weekendAreas(prefecture: string | null, days: Days): Named[] {
  const areas = prefecture ? coveredCities().filter(({ code }) => code.startsWith(prefecture)) : coveredPrefectures();
  return areas.map(({ code, name_ja, name_en, path }) => ({
    code,
    name_ja,
    name_en,
    path: weekendPath(path),
    events: countEvents(database(), { ...days, ...placeOf(code), states: DATED, undated: false }),
  }));
}

export const weekendPaths = (): string[] => [
  weekendPath(""),
  ...[...coveredPrefectures(), ...coveredCities()].filter(isForSearch).map(({ path }) => weekendPath(path)),
];
