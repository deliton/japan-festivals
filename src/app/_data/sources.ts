import { SUMMARY } from "@/lib/clauses";
import { all, database, first } from "@/lib/db";
import { must } from "@/lib/must";
import type { Lang } from "@/lib/dates";
import type { EventImage, EventSummary } from "@/lib/types";

const PHOTO = "SELECT 1 FROM event_image JOIN image ON image.id = image_id WHERE event_id = event.id";

export interface SourceRow {
  id: string;
  name_ja: string;
  name_en: string;
  terms: string;
  attribution: string | null;
  events: number;
  checked_on: string;
  site: string | null;
}

export function usedSources(): SourceRow[] {
  const rows = all<Omit<SourceRow, "site"> & { low: string; high: string }>(
    database(),
    `SELECT source.id, name_ja, name_en, terms, attribution, count(DISTINCT event_id) AS events,
       max(checked_on) AS checked_on, min(url) AS low, max(url) AS high
     FROM source JOIN event_source ON source_id = source.id
     GROUP BY source.id ORDER BY events DESC, source.id`,
  );
  return rows.map(({ low, high, ...row }) => {
    const { origin } = new URL(low);
    return { ...row, site: origin === new URL(high).origin ? `${origin}/` : null };
  });
}

export type Photo = Omit<EventImage, "taken_year" | "caption_ja" | "caption_en"> & { events: EventSummary[] };

export interface PhotoPage {
  photos: Photo[];
  page: number;
  pages: number;
}

function eventsById(ids: readonly number[]): Map<number, EventSummary> {
  const events = all<EventSummary>(
    database(),
    `${SUMMARY} WHERE event.id IN (SELECT value FROM json_each(?)) GROUP BY event.id`,
    [JSON.stringify(ids)],
  );
  return new Map(events.map((event) => [event.id, event]));
}

export function photoCredits(page = 1, size = 60): PhotoPage {
  const rows = all<Omit<Photo, "events"> & { total: number }>(
    database(),
    `SELECT id, kind, url, width, height, is_cropped, changes, author, source_name, page_url, licence, licence_url, credit_line,
       count(*) OVER () AS total
     FROM image WHERE kind <> 'illustration' AND EXISTS (SELECT 1 FROM event_image WHERE image_id = image.id)
     ORDER BY id LIMIT ? OFFSET ?`,
    [size, (page - 1) * size],
  );
  const wanted = "SELECT event_id, image_id FROM event_image JOIN json_each(?) ON image_id = value";
  const ids = [JSON.stringify(rows.map(({ id }) => id))];
  const links = all<{ event_id: number; image_id: number }>(database(), `${wanted} ORDER BY event_id`, ids);
  const byId = eventsById(links.map(({ event_id }) => event_id));
  const byImage = Map.groupBy(links, (link) => link.image_id);
  const photos = rows.map((photo) => ({
    ...photo,
    events: (byImage.get(photo.id) ?? []).flatMap(({ event_id }) => byId.get(event_id) ?? []),
  }));
  return { photos, page, pages: Math.ceil((rows[0]?.total ?? 0) / size) };
}

interface TextRow {
  id: number;
  lang: Lang;
  event_id: number;
  origin: "adapted" | "copied";
  source_name: string;
  source_url: string;
  licence: string;
  licence_url: string;
}

export type TextCredit = TextRow & { event: EventSummary };

export function textCredits(page = 1, size = 60): { texts: TextCredit[]; pages: number } {
  const rows = all<TextRow & { total: number }>(
    database(),
    `SELECT id, event_id, lang, origin, source_name, source_url, licence, licence_url, count(*) OVER () AS total
     FROM event_text WHERE origin <> 'own' ORDER BY event_id, lang LIMIT ? OFFSET ?`,
    [size, (page - 1) * size],
  );
  const events = eventsById(rows.map(({ event_id }) => event_id));
  const texts = rows.map((row) => ({ ...row, event: must(events.get(row.event_id)) }));
  return { texts, pages: Math.ceil((rows[0]?.total ?? 0) / size) };
}

interface DataFacts {
  events: number;
  exact: number;
  own_photo: number;
  place_photo: number;
  checked_from: string;
  checked_to: string;
}

export function dataFacts(): DataFacts | undefined {
  return first<DataFacts>(
    database(),
    `SELECT count(*) AS events,
       sum((SELECT position_precision IN ('point', 'venue') FROM place WHERE place.id = place_id)) AS exact,
       sum(EXISTS (${PHOTO} AND kind <> 'place')) AS own_photo,
       sum(EXISTS (${PHOTO} AND kind = 'place') AND NOT EXISTS (${PHOTO} AND kind <> 'place')) AS place_photo,
       (SELECT min(checked_on) FROM occurrence) AS checked_from, (SELECT max(checked_on) FROM occurrence) AS checked_to
     FROM event`,
  );
}
