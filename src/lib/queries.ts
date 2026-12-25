import type { DatabaseSync } from "node:sqlite";
import { clauseOf, type Filters, SUMMARY } from "./clauses";
import { all, first } from "./db";
import { calendar, evidence, festivalKind, images, placeTexts, texts } from "./parts";
import type { Addressed } from "./site";
import type { EventDetail, EventSummary } from "./types";

export type { Filters } from "./clauses";

export interface Page {
  items: EventSummary[];
  next: number | null;
}

export function listEvents(
  db: DatabaseSync,
  filters: Filters,
  limit = 50,
  offset = 0,
  order: "ASC" | "DESC" = "ASC",
): Page {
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

export function eventDetail(db: DatabaseSync, id: number, today: string): EventDetail | null {
  const event = first<EventSummary>(
    db,
    `${SUMMARY} WHERE event.id = ?
     ORDER BY coalesce(end_date, printf('%04d-%02d-31', year, coalesce(occurrence.month, 12))) < ?,
       abs(julianday(coalesce(start_date, printf('%04d-%02d-15', year, coalesce(occurrence.month, 12)))) - julianday(?)) LIMIT 1`,
    [id, today, today],
  );
  if (!event) return null;
  return {
    event,
    ...calendar(db, id),
    ...evidence(db, id),
    texts: texts(db, id),
    place_texts: placeTexts(db, event.place_id),
    kind: festivalKind(db, id),
    images: images(db, id, event.motif),
  };
}

const readable = (address: string): string => {
  try {
    return decodeURIComponent(address).normalize("NFKC").toLowerCase();
  } catch {
    return address;
  }
};

export function eventAt(db: DatabaseSync, address: string): number | null {
  if (/^\d{1,12}$/.test(address)) return Number(address);
  const slug = readable(address);
  const row = first<{ id: number }>(
    db,
    `SELECT id FROM event WHERE slug_ja = ? UNION ALL SELECT id FROM event WHERE slug_en = ?
     UNION ALL SELECT event_id FROM old_address WHERE slug = ? LIMIT 1`,
    [slug, slug, slug],
  );
  return row?.id ?? null;
}

export function indexableEvents(db: DatabaseSync): (Addressed & { checked_on: string })[] {
  return all(
    db,
    `SELECT slug_ja, slug_en, max(checked_on) AS checked_on FROM occurrence JOIN event ON event.id = event_id
     GROUP BY event_id HAVING count(start_date) + count(month) > 0 ORDER BY event_id`,
  );
}

export function isIndexable({ occurrences }: Pick<EventDetail, "occurrences">): boolean {
  return occurrences.some(({ start_date, month }) => start_date !== null || month !== null);
}

export function metaValue(db: DatabaseSync, key: string): string | null {
  return first<{ value: string }>(db, "SELECT value FROM meta WHERE key = ?", [key])?.value ?? null;
}
