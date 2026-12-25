import type { CardEvent } from "@/components/event/types";
import { thumb } from "@/components/event/thumb";
import { all, database } from "@/lib/db";
import type { EventSummary, ImageKind } from "@/lib/types";

interface CardImage {
  event_id: number;
  url: string;
  kind: ImageKind;
}

export function withImages(events: readonly EventSummary[]): CardEvent[] {
  if (events.length === 0) return [];
  const rows = all<CardImage>(
    database(),
    `SELECT event_id, url, kind FROM event_image JOIN image ON image.id = image_id
     WHERE event_id IN (${events.map(() => "?").join(", ")})
     ORDER BY instr('event organiser visitor place illustration', kind) DESC, image.id DESC`,
    events.map((event) => event.id),
  );
  const best = new Map(rows.map((row) => [row.event_id, row]));
  return events.map((event) => {
    const image = best.get(event.id);
    return image ? { ...event, image_url: thumb(image.url, 330), image_kind: image.kind } : { ...event };
  });
}
