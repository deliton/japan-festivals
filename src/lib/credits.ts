import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { all, first } from "./db";
import { IMAGE_COLUMNS } from "./parts";
import type { EventImage } from "./types";

export type Credit = EventImage & {
  event_id: number | null;
  event_name_ja: string | null;
  event_name_en: string | null;
  event_slug_ja: string | null;
  event_slug_en: string | null;
};

export interface Source {
  id: string;
  name_ja: string;
  name_en: string;
  terms: string;
  attribution: string | null;
  events: number;
  checked_on: string | null;
}

const FROM = `FROM image
  LEFT JOIN event_image ON event_image.id = (SELECT id FROM event_image AS link WHERE link.image_id = image.id ORDER BY id LIMIT 1)
  LEFT JOIN event ON event.id = event_id`;

export function listCredits(
  db: DatabaseSync,
  asked: { query?: string | undefined; ids?: number[] | undefined },
  limit: number,
  offset = 0,
) {
  const sql = ["1"];
  const values: SQLInputValue[] = [];
  if (asked.ids) {
    sql.push("image.id IN (SELECT value FROM json_each(?))");
    values.push(JSON.stringify(asked.ids));
  }
  const { query } = asked;
  if (query) {
    const fields = ["author", "source_name", "event.name_ja", "event.name_en"];
    sql.push(`(${fields.map((field) => `instr(lower(${field}), lower(?)) > 0`).join(" OR ")})`);
    values.push(...fields.map(() => query));
  }
  const where = `${FROM} WHERE ${sql.join(" AND ")}`;
  const total = first<{ total: number }>(db, `SELECT count(*) AS total ${where}`, values)?.total ?? 0;
  const items = all<Credit>(
    db,
    `SELECT ${IMAGE_COLUMNS}, event_id, event.name_ja AS event_name_ja, event.name_en AS event_name_en,
       slug_ja AS event_slug_ja, slug_en AS event_slug_en
     ${where} ORDER BY image.id LIMIT ? OFFSET ?`,
    [...values, limit, offset],
  );
  return { items, total, next: offset + limit < total ? offset + limit : null };
}

export function listSources(db: DatabaseSync): Source[] {
  return all<Source>(
    db,
    `SELECT source.id, name_ja, name_en, terms, attribution, count(DISTINCT event_id) AS events, max(checked_on) AS checked_on
     FROM source LEFT JOIN event_source ON source_id = source.id GROUP BY source.id ORDER BY events DESC, source.id`,
  );
}
