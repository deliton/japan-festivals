import type { Lang } from "@/lib/dates";
import { editionDays } from "@/lib/edition";
import { EVENT_PAGE } from "./copy";
import { plainRange } from "./dates";
import type { EventDetail } from "@/lib/types";

export interface PastRow {
  year: number;
  label: string;
  text: string;
}

interface Edition {
  year: number;
  start: string | null;
  end: string | null;
  state: EventDetail["past"][number]["state"];
}

function editionText({ start, end, state }: Edition, lang: Lang): string {
  const words = EVENT_PAGE[lang];
  const note = { held: "", cancelled: words.cancelled, not_held: words.notHeld }[state];
  const days = start && end ? plainRange(start, end, lang) : "";
  if (!note || !days) return days || `${note.charAt(0).toUpperCase()}${note.slice(1)}`;
  return lang === "ja" ? `${days}（${note}）` : `${days} (${note})`;
}

function earlier(detail: EventDetail): Edition[] {
  const { event, occurrences, past } = detail;
  const current = new Set(editionDays(detail).map((day) => day.start_date));
  const listed = new Set(past.map((item) => item.year));
  return occurrences.flatMap(({ year, start_date: start, end_date: end, state }): Edition[] => {
    if (year >= event.year || listed.has(year) || current.has(start)) return [];
    if (state === "cancelled") return [{ year, start, end, state }];
    return state === "confirmed" ? [{ year, start, end, state: "held" }] : [];
  });
}

export function pastRows(detail: EventDetail, lang: Lang): PastRow[] {
  const listed = detail.past.map(({ year, main_day, state }): Edition => ({
    year,
    start: main_day,
    end: main_day,
    state,
  }));
  return [...listed, ...earlier(detail)]
    .map((edition) => ({
      year: edition.year,
      label: lang === "ja" ? `${edition.year}年` : String(edition.year),
      text: editionText(edition, lang),
    }))
    .filter((row) => row.text)
    .toSorted((a, b) => b.year - a.year);
}
