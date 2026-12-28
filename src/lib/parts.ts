import type { DatabaseSync } from "node:sqlite";
import { inflateRawSync } from "node:zlib";
import { all, first } from "./db";
import type {
  EventDetail,
  EventImage,
  EventText,
  FestivalKind,
  Occurrence,
  Rule,
  SourcedText,
  TextOrigin,
} from "./types";

interface Packed {
  content: Uint8Array;
}

const TEXT_COLUMNS = "lang, content, origin, source_name, source_url, source_revision, licence";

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

function unpacked<Text>({ content, ...columns }: Packed): Text {
  return { ...columns, ...JSON.parse(inflateRawSync(content).toString("utf8")) } as Text;
}

export function texts(db: DatabaseSync, event: number): EventText[] {
  const sql = `SELECT history_subject, licence_url, ${TEXT_COLUMNS} FROM event_text WHERE event_id = ?`;
  return all<Packed & TextOrigin>(db, sql, [event]).map(unpacked<EventText>);
}

export function placeTexts(db: DatabaseSync, place: number): SourcedText[] {
  const sql = `SELECT ${TEXT_COLUMNS} FROM place_text WHERE place_id = ? ORDER BY id`;
  return all<Packed>(db, sql, [place]).map(unpacked<SourcedText>);
}

export function festivalKind(db: DatabaseSync, event: number): FestivalKind | null {
  const rows = all<Packed & { kind: string; name: string }>(
    db,
    `SELECT kind_text.kind, kind_text.name, ${TEXT_COLUMNS} FROM kind_text
     JOIN event ON festival_kind = kind_text.kind WHERE event.id = ? ORDER BY kind_text.id`,
    [event],
  );
  const [ja, en] = rows;
  if (!ja || !en) return null;
  const found = rows.map(({ kind: _kind, name: _name, ...row }) => unpacked<SourcedText>(row));
  return { id: ja.kind, name_ja: ja.name, name_en: en.name, texts: found };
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

export function evidence(db: DatabaseSync, event: number): Pick<EventDetail, "sources" | "facts" | "tier_reasons"> {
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
    tier_reasons: all(
      db,
      "SELECT criterion, counts, statement_ja, statement_en, source_ja, source_en, source_url FROM tier_reason WHERE event_id = ? ORDER BY id",
      [event],
    ),
  };
}
