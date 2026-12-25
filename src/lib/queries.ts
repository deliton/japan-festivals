import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { inflateRawSync } from "node:zlib";
import { all, first } from "./db";
import { distanceKm, score } from "./ranking";
import { matchExpression } from "./search";
import type { EventDetail, EventImage, EventSummary, EventType, Occurrence, Rule, State } from "./types";

const SUMMARY = `
  SELECT event.id, event.name_ja, event.name_en, title_ja, title_en, highlight_ja, type, has_fireworks, category,
    scale, motif, is_platinum, place_id, place.name_ja AS place_ja, place.kind AS place_kind, name_reading AS place_reading, place.name_en AS place_en,
    address_ja, town_en, municipality_code AS city_code, municipality.name_ja AS city_ja, municipality.name_en AS city_en,
    prefecture_ja, prefecture_en, lat, lon, position_precision, occurrence.id AS occurrence_id, year, start_date, end_date, occurrence.month, state,
    basis, stability
  FROM occurrence
  JOIN event ON event.id = occurrence.event_id
  JOIN place ON place.id = place_id
  JOIN municipality ON code = municipality_code
  JOIN rule ON rule.event_id = event.id`;

export interface Filters {
  from?: string;
  to?: string;
  type?: EventType;
  states?: State[];
  city?: string;
  query?: string;
  undated?: boolean;
}

interface Clause {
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

function clauseOf(filters: Filters): Clause {
  const clause: Clause = { sql: [], values: [] };
  dateClause(filters, clause);
  if (filters.type) {
    clause.sql.push(filters.type === "fireworks" ? "has_fireworks = 1" : "type = 'matsuri'");
  }
  if (filters.city) {
    clause.sql.push("place_id IN (SELECT id FROM place WHERE municipality_code = ?)");
    clause.values.push(filters.city);
  }
  if (filters.states?.length) {
    clause.sql.push(`state IN (${filters.states.map(() => "?").join(", ")})`);
    clause.values.push(...filters.states);
  }
  if (filters.query) {
    const match = matchExpression(filters.query);
    clause.sql.push(match ? "event.id IN (SELECT rowid FROM event_search WHERE event_search MATCH ?)" : "0");
    if (match) clause.values.push(match);
  }
  return clause;
}

export interface Page {
  items: EventSummary[];
  next: number | null;
}

export function listEvents(db: DatabaseSync, filters: Filters, limit = 50, offset = 0): Page {
  const { sql, values } = clauseOf(filters);
  const rows = all<EventSummary>(
    db,
    `${SUMMARY} WHERE ${sql.join(" AND ")}
     ORDER BY coalesce(start_date, printf('%04d-%02d-99', year, occurrence.month)), is_platinum DESC, event.id
     LIMIT ? OFFSET ?`,
    [...values, limit + 1, offset],
  );
  return { items: rows.slice(0, limit), next: rows.length > limit ? offset + limit : null };
}

export function countEvents(db: DatabaseSync, filters: Filters): number {
  const { sql, values } = clauseOf(filters);
  const row = first<{ total: number }>(
    db,
    `SELECT count(*) AS total FROM occurrence JOIN event ON event.id = event_id WHERE ${sql.join(" AND ")}`,
    values,
  );
  return row?.total ?? 0;
}

export type NearItem = EventSummary & { distance_km: number };

export interface NearOptions extends Filters {
  lat: number;
  lon: number;
  radiusKm: number;
  today: string;
  sort: "best" | "distance" | "date";
  limit: number;
}

const sorters = {
  distance: (a: NearItem, b: NearItem) => a.distance_km - b.distance_km,
  date: (a: NearItem, b: NearItem) => (a.start_date ?? "9999").localeCompare(b.start_date ?? "9999"),
};

export function nearEvents(db: DatabaseSync, options: NearOptions): NearItem[] {
  const { lat, lon, radiusKm, today, sort, limit } = options;
  const { sql, values } = clauseOf(options);
  const latSpan = radiusKm / 110.5;
  const lonSpan = radiusKm / (111.3 * Math.cos((lat * Math.PI) / 180));
  const rows = all<EventSummary>(
    db,
    `${SUMMARY} WHERE event.id IN (
       SELECT id FROM event_position WHERE max_lat >= ? AND min_lat <= ? AND max_lon >= ? AND min_lon <= ?
     ) AND ${sql.join(" AND ")}`,
    [lat - latSpan, lat + latSpan, lon - lonSpan, lon + lonSpan, ...values],
  );
  const near = rows
    .map((row) => ({ ...row, distance_km: Math.round(distanceKm(lat, lon, row.lat!, row.lon!) * 10) / 10 }))
    .filter((row) => row.distance_km <= radiusKm);
  if (sort === "best") {
    const scored = near.map((row) => ({ row, value: score(row, today, row.distance_km) }));
    return scored.sort((a, b) => b.value - a.value || a.row.id - b.row.id).slice(0, limit).map(({ row }) => row);
  }
  return near.sort((a, b) => sorters[sort](a, b) || a.id - b.id).slice(0, limit);
}

export interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface Cluster {
  lat: number;
  lon: number;
  total: number;
  matsuri: number;
  fireworks: number;
  unconfirmed: number;
}

export const PIN_ZOOM = 14;
const CELLS_PER_TILE = 4;

export function mapEvents(db: DatabaseSync, bounds: Bounds, zoom: number, filters: Filters) {
  const { sql, values } = clauseOf(filters);
  const box = "id IN (SELECT id FROM event_position WHERE max_lat >= ? AND min_lat <= ? AND max_lon >= ? AND min_lon <= ?)";
  const area = [bounds.south, bounds.north, bounds.west, bounds.east];
  const where = `event.${box} AND ${sql.join(" AND ")}`;
  if (zoom >= PIN_ZOOM) {
    const pins = all<EventSummary>(db, `${SUMMARY} WHERE ${where} ORDER BY event.id LIMIT 500`, [...area, ...values]);
    return { clusters: [] as Cluster[], pins };
  }
  const cell = 360 / 2 ** zoom / CELLS_PER_TILE;
  const clusters = all<Cluster>(
    db,
    `SELECT avg((min_lat + max_lat) / 2) AS lat, avg((min_lon + max_lon) / 2) AS lon, count(*) AS total,
       sum(type = 'matsuri') AS matsuri, sum(type = 'fireworks') AS fireworks,
       sum(state NOT IN ('confirmed', 'cancelled')) AS unconfirmed
     FROM event_position AS position
     JOIN event ON event.id = position.id
     JOIN occurrence ON occurrence.event_id = event.id
     WHERE max_lat >= ? AND min_lat <= ? AND max_lon >= ? AND min_lon <= ?
       AND is_platinum = 0 AND ${sql.join(" AND ")}
     GROUP BY CAST((min_lat + 90) / ? AS INTEGER), CAST((min_lon + 180) / ? AS INTEGER)
     ORDER BY total DESC`,
    [...area, ...values, cell * 0.8, cell],
  );
  const pins = all<EventSummary>(db, `${SUMMARY} WHERE is_platinum = 1 AND ${where}`, [...area, ...values]);
  return { clusters, pins };
}

interface PackedText {
  lang: "ja" | "en";
  history_subject: string | null;
  content: Uint8Array;
  licence: string;
}

const IMAGE = `SELECT image.id, kind, url, width, height, taken_year, is_cropped, caption_ja, caption_en, author, source_name,
  page_url, licence, licence_url, credit_line FROM image`;

function images(db: DatabaseSync, event: number, motif: string): EventImage[] {
  const own = all<EventImage>(
    db,
    `${IMAGE} JOIN event_image ON image_id = image.id WHERE event_id = ?
     ORDER BY instr('event organiser visitor place illustration', kind), image.id`,
    [event],
  );
  if (own.some((image) => image.kind !== "place")) return own;
  return [...own, ...all<EventImage>(db, `${IMAGE} WHERE motif = ? ORDER BY id LIMIT 1`, [motif])];
}

export function eventDetail(db: DatabaseSync, id: number, today: string): EventDetail | null {
  const event = first<EventSummary>(
    db,
    `${SUMMARY} WHERE event.id = ?
     ORDER BY (coalesce(end_date, printf('%04d-%02d-99', year, coalesce(occurrence.month, 12))) < ?), year, start_date LIMIT 1`,
    [id, today],
  );
  if (!event) return null;
  const texts = all<PackedText>(db, "SELECT lang, history_subject, content, licence FROM event_text WHERE event_id = ?", [id]);
  return {
    event,
    occurrences: all<Occurrence>(
      db,
      `SELECT year, start_date, end_date, month, state, alternative_start, alternative_end, checked_on
       FROM occurrence WHERE event_id = ? ORDER BY year, start_date`,
      [id],
    ),
    rule: first<Rule>(
      db,
      `SELECT kind, month, day, nth, weekday, first_offset, length, every_years, basis, stability FROM rule WHERE event_id = ?`,
      [id],
    ) ?? null,
    past: all(db, "SELECT year, main_day, state FROM past_date WHERE event_id = ? ORDER BY year DESC, main_day DESC", [id]),
    sources: all(
      db,
      `SELECT url, name_ja, name_en, terms, attribution, checked_on FROM event_source
       JOIN source ON source.id = source_id WHERE event_id = ? ORDER BY event_source.id`,
      [id],
    ),
    texts: texts.map(({ content, ...text }) => ({
      ...text,
      ...(JSON.parse(inflateRawSync(content).toString("utf8")) as { about: string | null; history: string | null }),
    })),
    images: images(db, id, event.motif),
    platinum: all(
      db,
      "SELECT criterion, statement_ja, statement_en, source_url, checked_on FROM platinum_criterion WHERE event_id = ?",
      [id],
    ),
  };
}

export function cities(db: DatabaseSync): { code: string; name_ja: string; name_en: string }[] {
  return all(db, "SELECT code, name_ja, name_en FROM municipality ORDER BY code");
}

export function indexableEvents(db: DatabaseSync): { id: number; checked_on: string }[] {
  return all(
    db,
    `SELECT event_id AS id, max(checked_on) AS checked_on FROM occurrence
     JOIN rule USING (event_id) WHERE ${INDEXABLE} GROUP BY event_id ORDER BY event_id`,
  );
}

const INDEXABLE = "basis NOT IN ('registry', 'none') OR stability = 'matched_recent_year'";

export function isIndexable(event: Pick<EventSummary, "basis" | "stability">): boolean {
  return !["registry", "none"].includes(event.basis) || event.stability === "matched_recent_year";
}

export function metaValue(db: DatabaseSync, key: string): string | null {
  return first<{ value: string }>(db, "SELECT value FROM meta WHERE key = ?", [key])?.value ?? null;
}
