import type { CardEvent } from "@/components/event/types";
import { fillCells } from "@/components/event/fill";
import { type Days, type Weekends, weekendsAt } from "@/components/weekend/days";
import { todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { countEvents, type Filters } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import type { State } from "@/lib/types";
import type { Area } from "./area-tree";
import { coveredCities, coveredPrefectures } from "./areas";

const ENOUGH_FOR_A_PAGE = 150;
const MOST = 1000;
const NEXT_ROWS = 12;
const HELD: State[] = ["confirmed", "expected", "uncertain"];

export const hasWeekendPage = ({ code, events }: Pick<Area, "code" | "events">): boolean =>
  code.length === 2 ? events > 0 : events >= ENOUGH_FOR_A_PAGE;

export const weekendPath = (path: string): string => `${path}/this-weekend`;

const placeOf = (code: string | null): Filters =>
  code === null ? {} : code.length === 2 ? { prefecture: code } : { city: code };

function eventsOn(days: Days, code: string | null, states: State[], sort: "date" | "best"): CardEvent[] {
  const filters = { ...days, ...placeOf(code), states, undated: false };
  return rankEvents(database(), filters, { sort, today: days.from, limit: MOST }).items.map((event) => ({ ...event }));
}

export interface Weekend extends Weekends {
  today: string;
  events: CardEvent[];
  cards: CardEvent[];
  following: CardEvent[];
  followingTotal: number;
  later: CardEvent[];
  undated: number;
}

export function weekendIn(code: string | null, today = todayInJapan()): Weekend {
  const weekends = weekendsAt(today);
  const { now, next } = weekends;
  const events = eventsOn(now, code, [...HELD, "cancelled"], "date");
  const following = eventsOn(next, code, HELD, "date");
  const ahead = { from: now.to, ...placeOf(code), states: HELD, undated: false };
  return {
    ...weekends,
    today,
    events,
    cards: fillCells(eventsOn(now, code, HELD, "best")),
    following: following.slice(0, NEXT_ROWS),
    followingTotal: following.length,
    later: events.length > 0 ? [] : fillCells(rankEvents(database(), ahead, { sort: "date", today, limit: 8 }).items),
    undated: countEvents(database(), {
      from: now.from,
      to: now.from,
      ...placeOf(code),
      states: ["month_only"],
    }),
  };
}

type WeekendArea = Pick<Area, "code" | "name_ja" | "name_en" | "path" | "events">;

export function weekendAreas(prefecture: string | null, days: Days): WeekendArea[] {
  const areas = prefecture ? coveredCities().filter(({ code }) => code.startsWith(prefecture)) : coveredPrefectures();
  return areas.filter(hasWeekendPage).map(({ code, name_ja, name_en, path }) => ({
    code,
    name_ja,
    name_en,
    path: weekendPath(path),
    events: countEvents(database(), { ...days, ...placeOf(code), states: HELD, undated: false }),
  }));
}

export const weekendPaths = (): string[] => [
  weekendPath(""),
  ...[...coveredPrefectures(), ...coveredCities()].filter(hasWeekendPage).map(({ path }) => weekendPath(path)),
];
