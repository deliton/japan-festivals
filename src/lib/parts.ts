import type { DatabaseSync } from "node:sqlite";
import { inflateRawSync } from "node:zlib";
import { all, first } from "./db";
import type { EventDetail, EventImage, Occurrence, Rule } from "./types";

interface PackedText {
  lang: "ja" | "en";
  history_subject: string | null;
  content: Uint8Array;
  licence: string;
}

const IMAGE = `SELECT image.id, kind, url, width, height, taken_year, is_cropped, caption_ja, caption_en, author, source_name,
  page_url, licence, licence_url, credit_line FROM image`;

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

export function texts(db: DatabaseSync, event: number): EventDetail["texts"] {
  const packed = all<PackedText>(
    db,
    "SELECT lang, history_subject, content, licence FROM event_text WHERE event_id = ?",
    [event],
  );
  return packed.map(({ content, ...text }) => ({
    ...text,
    ...(JSON.parse(inflateRawSync(content).toString("utf8")) as { about: string | null; history: string | null }),
  }));
}

export function calendar(db: DatabaseSync, event: number): Pick<EventDetail, "occurrences" | "rule" | "past"> {
  return {
    occurrences: all<Occurrence>(
      db,
      `SELECT year, start_date, end_date, month, state, alternative_start, alternative_end, checked_on
       FROM occurrence WHERE event_id = ? ORDER BY year, start_date`,
      [event],
    ),
    rule:
      first<Rule>(
        db,
        `SELECT kind, month, day, nth, weekday, first_offset, length, every_years, basis, stability FROM rule WHERE event_id = ?`,
        [event],
      ) ?? null,
    past: all(db, "SELECT year, main_day, state FROM past_date WHERE event_id = ? ORDER BY year DESC, main_day DESC", [
      event,
    ]),
  };
}
