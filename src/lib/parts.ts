import type { DatabaseSync } from "node:sqlite";
import { inflateRawSync } from "node:zlib";
import { all, first } from "./db";
import type { EventDetail, EventImage, EventText, Occurrence, Rule, TextOrigin } from "./types";

type PackedText = TextOrigin & Pick<EventText, "lang" | "history_subject"> & { content: Uint8Array };

export const IMAGE_COLUMNS = `image.id, kind, url, width, height, taken_year, taken_on, is_cropped, changes, focus_x, focus_y,
  caption_ja, caption_en, author, source_name, page_url, licence, licence_url, credit_line`;
const IMAGE = `SELECT ${IMAGE_COLUMNS} FROM image`;

export function images(db: DatabaseSync, event: number, motif: string): EventImage[] {
  const own = all<EventImage>(
    db,
    `${IMAGE} JOIN event_image ON image_id = image.id WHERE event_id = ?
     ORDER BY instr('event organiser visitor place illustration', kind), image.id`,
    [event],
  );
  if (own.some((image) => image.kind !== "place")) return own;
  return [...own, ...all<EventImage>(db, `${IMAGE} WHERE motif = ? ORDER BY id LIMIT 1`, [motif])];
}

export function texts(db: DatabaseSync, event: number): EventText[] {
  const packed = all<PackedText>(
    db,
    `SELECT lang, history_subject, content, origin, source_name, source_url, source_revision, licence, licence_url
     FROM event_text WHERE event_id = ?`,
    [event],
  );
  return packed.map(({ content, ...text }) => ({
    ...text,
    ...(JSON.parse(inflateRawSync(content).toString("utf8")) as Pick<EventText, "about" | "history">),
  }));
}

export function calendar(db: DatabaseSync, event: number): Pick<EventDetail, "occurrences" | "rule" | "past"> {
  const rule = first<Rule>(
    db,
    `SELECT kind, month, day, nth, weekday, first_offset, length, every_years, basis, stability FROM rule WHERE event_id = ?`,
    [event],
  );
  return {
    occurrences: all<Occurrence>(
      db,
      `SELECT year, start_date, end_date, month, state, alternative_start, alternative_end, checked_on
       FROM occurrence WHERE event_id = ? ORDER BY year, start_date`,
      [event],
    ),
    rule: rule ?? null,
    past: all(db, "SELECT year, main_day, state FROM past_date WHERE event_id = ? ORDER BY year DESC, main_day DESC", [
      event,
    ]),
  };
}

export function evidence(db: DatabaseSync, event: number): Pick<EventDetail, "sources" | "facts" | "platinum"> {
  return {
    sources: all(
      db,
      `SELECT url, name_ja, name_en, terms, attribution, checked_on FROM event_source
       JOIN source ON source.id = source_id WHERE event_id = ? ORDER BY event_source.id`,
      [event],
    ),
    facts: all(
      db,
      `SELECT key, value_ja, value_en, name_ja AS source_ja, name_en AS source_en FROM event_fact
       JOIN source ON source.id = source_id WHERE event_id = ? ORDER BY event_fact.id`,
      [event],
    ),
    platinum: all(
      db,
      "SELECT criterion, statement_ja, statement_en, source_url, checked_on FROM platinum_criterion WHERE event_id = ?",
      [event],
    ),
  };
}
