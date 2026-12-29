import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { all } from "./db";
import { boxAround, distanceKm, type Point } from "./geo";
import { matchExpression } from "./search";
import type { EventType, Rank, Scale, State } from "./types";

export const SUMMARY = `
  SELECT event.id, event.name_ja, event.name_reading AS reading, event.name_en, title_ja, title_en, highlight_ja, type, has_fireworks, category,
    scale, event.motif, tier, official_url, slug_ja, slug_en, place_id, place.name_ja AS place_ja, place.kind AS place_kind,
    place.name_reading AS place_reading, place.name_en AS place_en,
    address_ja, town_ja, town_en, substr(municipality_code, 1, 2) AS prefecture_code,
    municipality_code AS city_code, parent_code AS city_parent, municipality.name_ja AS city_ja, municipality.name_en AS city_en,
    prefecture_ja, prefecture_en, lat, lon, position_precision, occurrence.id AS occurrence_id, year, start_date, end_date, occurrence.month, state,
    basis, stability, image.id AS image_id, image.url AS image_url, image.kind AS image_kind,
    image.width AS image_width, image.height AS image_height, focus_x AS image_focus_x, focus_y AS image_focus_y, image.credit_line AS image_credit
  FROM occurrence
  JOIN event ON event.id = occurrence.event_id
  JOIN place ON place.id = place_id
  JOIN municipality ON code = municipality_code
  JOIN rule ON rule.event_id = event.id
  LEFT JOIN image ON image.id = (SELECT image_id FROM event_image WHERE event_id = event.id ORDER BY id LIMIT 1)`;

export interface Filters {
  from?: string | undefined;
  to?: string | undefined;
  type?: EventType | undefined;
  states?: State[] | undefined;
  city?: string | undefined;
  prefecture?: string | undefined;
  prefectures?: string[] | undefined;
  scales?: Scale[] | undefined;
  tier?: Rank | undefined;
  near?: { places: Point[]; radiusKm?: number | undefined } | undefined;
  query?: string | undefined;
  undated?: boolean | undefined;
}

export interface Clause {
  sql: string[];
  values: SQLInputValue[];
}

function monthNumber(day: string): number {
  return Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));
}

function dateClause({ from, to, undated = true }: Filters, clause: Clause): void {
  const dated: string[] = ["start_date IS NOT NULL"];
  const open: string[] = ["start_date IS NULL"];
  const datedValues: SQLInputValue[] = [];
  const openValues: SQLInputValue[] = [];
  if (from) {
    dated.push("end_date >= ?");
    datedValues.push(from);
    open.push("year * 12 + occurrence.month >= ?");
    openValues.push(monthNumber(from));
  }
  if (to) {
    dated.push("start_date <= ?");
    datedValues.push(to);
    open.push("year * 12 + occurrence.month <= ?");
    openValues.push(monthNumber(to));
  }
  if (undated) {
    clause.sql.push(`((${dated.join(" AND ")}) OR (${open.join(" AND ")}))`);
    clause.values.push(...datedValues, ...openValues);
  } else {
    clause.sql.push(dated.join(" AND "));
    clause.values.push(...datedValues);
  }
}

function placeClause(db: DatabaseSync, { city, prefecture, prefectures, near }: Filters, clause: Clause): void {
  if (city) {
    clause.sql.push(
      "place_id IN (SELECT id FROM place WHERE municipality_code IN (SELECT code FROM municipality WHERE ? IN (code, parent_code)))",
    );
    clause.values.push(city);
  }
  if (prefecture) {
    clause.sql.push("place_id IN (SELECT id FROM place WHERE municipality_code BETWEEN ? AND ?)");
    clause.values.push(`${prefecture}000`, `${prefecture}999`);
  }
  if (prefectures) {
    clause.sql.push(
      "place_id IN (SELECT id FROM place WHERE substr(municipality_code, 1, 2) IN (SELECT value FROM json_each(?)))",
    );
    clause.values.push(JSON.stringify(prefectures));
  }
  if (near?.radiusKm) {
    clause.sql.push("event.id IN (SELECT value FROM json_each(?))");
    clause.values.push(JSON.stringify(eventsWithin(db, near.places, near.radiusKm)));
  }
}

function oneOf(column: "scale" | "state", allowed: string[] | undefined, clause: Clause): void {
  if (!allowed?.length) return;
  clause.sql.push(`${column} IN (${allowed.map(() => "?").join(", ")})`);
  clause.values.push(...allowed);
}

function wordClause(query: string, clause: Clause): void {
  const match = matchExpression(query);
  clause.sql.push(match ? "event.id IN (SELECT rowid FROM event_search WHERE event_search MATCH ?)" : "0");
  if (match) clause.values.push(match);
}

export function clauseOf(db: DatabaseSync, filters: Filters): Clause {
  const clause: Clause = { sql: [], values: [] };
  dateClause(filters, clause);
  if (filters.type) clause.sql.push(filters.type === "fireworks" ? "has_fireworks = 1" : "type = 'matsuri'");
  if (filters.tier) {
    clause.sql.push("tier >= ?");
    clause.values.push(filters.tier);
  }
  oneOf("scale", filters.scales, clause);
  oneOf("state", filters.states, clause);
  placeClause(db, filters, clause);
  if (filters.query) wordClause(filters.query, clause);
  return clause;
}

function eventsWithin(db: DatabaseSync, places: Point[], radiusKm: number): number[] {
  const found = new Set<number>();
  for (const place of places) {
    const { south, north, west, east } = boxAround(place, radiusKm);
    const rows = all<{ id: number; lat: number; lon: number }>(
      db,
      `SELECT event.id, lat, lon FROM event_position JOIN event ON event.id = event_position.id JOIN place ON place.id = place_id
       WHERE max_lat >= ? AND min_lat <= ? AND max_lon >= ? AND min_lon <= ?`,
      [south, north, west, east],
    );
    for (const row of rows) if (distanceKm(place, row) <= radiusKm) found.add(row.id);
  }
  return [...found];
}
