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
  const counted = all<AreaHit>(
    db,
    `SELECT area.code, area.name_ja, area.name_en, area.prefecture_ja, area.prefecture_en,
       (SELECT count(*) FROM event JOIN place ON place.id = place_id JOIN municipality ON code = municipality_code
        WHERE area.code IN (code, parent_code)) AS events
     FROM municipality AS area ORDER BY area.code`,
  );
  const held = all<{ code: string; events: number }>(
    db, "SELECT substr(municipality_code, 1, 2) AS code, count(*) AS events FROM event JOIN place ON place.id = place_id GROUP BY 1",
  );
  const heldBy = new Map(held.map(({ code, events }) => [code, events]));
  const whole = prefectures.map(({ code, name_ja, name_en }) => ({
    code, name_ja, name_en, prefecture_ja: name_ja, prefecture_en: name_en, events: heldBy.get(code) ?? 0,
  }));
  const wanted = fold(query).trim();
  return [...whole, ...counted]
    .filter((area) => fold(area.name_ja).includes(wanted) || fold(area.name_en).includes(wanted))
    .sort((a, b) => b.events - a.events || a.code.length - b.code.length || a.code.localeCompare(b.code))
    .slice(0, MAX_AREAS);
}

export function suggest(db: DatabaseSync, query: string, today: string): { events: EventSummary[]; areas: AreaHit[] } {
  const once = new Map<number, EventSummary>();
  for (const from of [today, undefined]) {
    for (const event of listEvents(db, { query, from }, READ_AHEAD).items) if (!once.has(event.id)) once.set(event.id, event);
    if (once.size >= MAX_EVENTS) break;
  }
  return { events: [...once.values()].slice(0, MAX_EVENTS), areas: areaHits(db, query) };
}
