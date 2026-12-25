import type { DatabaseSync } from "node:sqlite";
import prefectures from "../../data/prefectures.json";
import { all } from "./db";
import { listEvents } from "./queries";
import { fold } from "./search";
import type { EventSummary } from "./types";

export interface AreaHit {
  code: string;
  name_ja: string;
  name_en: string;
  prefecture_ja: string;
  prefecture_en: string;
  events: number;
}

const MAX_EVENTS = 8;
const MAX_AREAS = 6;
const READ_AHEAD = 40;

function areaHits(db: DatabaseSync, query: string): AreaHit[] {
  const held = new Map<string, number>();
  const counted = all<{ code: string; parent: string | null; events: number }>(
    db,
    `SELECT code, parent_code AS parent, count(*) AS events FROM event
     JOIN place ON place.id = place_id JOIN municipality ON code = municipality_code GROUP BY code`,
  );
  for (const { code, parent, events } of counted) {
    for (const area of [code, parent, code.slice(0, 2)]) if (area) held.set(area, (held.get(area) ?? 0) + events);
  }
  const towns = all<Omit<AreaHit, "events">>(
    db,
    "SELECT code, name_ja, name_en, prefecture_ja, prefecture_en FROM municipality ORDER BY code",
  );
  const whole = prefectures.map(({ code, name_ja, name_en }) => ({
    code,
    name_ja,
    name_en,
    prefecture_ja: name_ja,
    prefecture_en: name_en,
  }));
  const wanted = fold(query).trim();
  return [...whole, ...towns]
    .filter((area) => fold(area.name_ja).includes(wanted) || fold(area.name_en).includes(wanted))
    .map((area) => ({ ...area, events: held.get(area.code) ?? 0 }))
    .toSorted((a, b) => b.events - a.events || a.code.length - b.code.length || a.code.localeCompare(b.code))
    .slice(0, MAX_AREAS);
}

export function suggest(db: DatabaseSync, query: string, today: string): { events: EventSummary[]; areas: AreaHit[] } {
  const once = new Map<number, EventSummary>();
  for (const [from, order] of [
    [today, "ASC"],
    [undefined, "DESC"],
  ] as const) {
    for (const event of listEvents(db, { query, from }, READ_AHEAD, 0, order).items)
      if (!once.has(event.id)) once.set(event.id, event);
    if (once.size >= MAX_EVENTS) break;
  }
  return { events: [...once.values()].slice(0, MAX_EVENTS), areas: areaHits(db, query) };
}
