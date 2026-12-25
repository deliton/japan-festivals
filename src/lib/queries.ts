import type { DatabaseSync } from "node:sqlite";
import { inflateRawSync } from "node:zlib";
import { clauseOf, type Filters, SUMMARY } from "./clauses";
import { all, first } from "./db";
import type { EventDetail, EventImage, EventSummary, EventText, Occurrence, Rule, TextOrigin } from "./types";

export type { Filters } from "./clauses";

export interface Page {
  items: EventSummary[];
  next: number | null;
}

export function listEvents(db: DatabaseSync, filters: Filters, limit = 50, offset = 0, order: "ASC" | "DESC" = "ASC"): Page {
  const { sql, values } = clauseOf(db, filters);
  const rows = all<EventSummary>(
    db,
    `${SUMMARY} WHERE ${sql.join(" AND ")}
     ORDER BY coalesce(start_date, printf('%04d-%02d-99', year, occurrence.month)) ${order}, is_platinum DESC, event.id
     LIMIT ? OFFSET ?`,
    [...values, limit + 1, offset],
  );
  return { items: rows.slice(0, limit), next: rows.length > limit ? offset + limit : null };
}

export function countEvents(db: DatabaseSync, filters: Filters): number {
  const { sql, values } = clauseOf(db, filters);
  const row = first<{ total: number }>(
    db,
    `SELECT count(*) AS total FROM occurrence JOIN event ON event.id = event_id WHERE ${sql.join(" AND ")}`,
    values,
  );
  return row?.total ?? 0;
}

type PackedText = TextOrigin & { content: Uint8Array };

export const IMAGE_COLUMNS = `image.id, kind, url, width, height, taken_year, taken_on, is_cropped, changes, focus_x, focus_y,
  caption_ja, caption_en, author, source_name, page_url, licence, licence_url, credit_line`;
const IMAGE = `SELECT ${IMAGE_COLUMNS} FROM image`;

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
     ORDER BY coalesce(end_date, printf('%04d-%02d-31', year, coalesce(occurrence.month, 12))) < ?,
       abs(julianday(coalesce(start_date, printf('%04d-%02d-15', year, coalesce(occurrence.month, 12)))) - julianday(?)) LIMIT 1`,
    [id, today, today],
  );
  if (!event) return null;
  const texts = all<PackedText>(
    db,
    `SELECT lang, history_subject, content, origin, source_name, source_url, source_revision, licence, licence_url
     FROM event_text WHERE event_id = ?`,
    [id],
  );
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
      ...(JSON.parse(inflateRawSync(content).toString("utf8")) as Pick<EventText, "about" | "history">),
    })),
    images: images(db, id, event.motif),
    facts: all(
      db,
      `SELECT key, value_ja, value_en, name_ja AS source_ja, name_en AS source_en FROM event_fact
       JOIN source ON source.id = source_id WHERE event_id = ? ORDER BY event_fact.id`,
      [id],
    ),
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
