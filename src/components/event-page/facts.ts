import { type Lang, rangeText } from "@/lib/dates";
import { editionDays, isOver } from "@/lib/edition";
import { placeText, ruleText, streetText } from "@/lib/text";
import { EVENT_PAGE, FACT_LABEL, SCALE_LABEL, UNKNOWN } from "./copy";
import type { EventDetail, EventSummary } from "@/lib/types";

export interface FactRow {
  key: string;
  label: string;
  value: string;
  lang?: "ja" | undefined;
  notes: string[];
}

const EXACT = new Set(["point", "venue"]);

export const isExact = (event: EventSummary): boolean => event.lat !== null && EXACT.has(event.position_precision);

const NAMED_AFTER_PLACE = new Set(["shrine", "temple"]);

export const isUnread = ({ place_kind, reading, place_reading, name_ja }: EventSummary): boolean =>
  NAMED_AFTER_PLACE.has(place_kind) && !reading && !place_reading && /\p{Script=Han}/u.test(name_ja);

function addressBeside(event: EventSummary): string {
  const address = streetText(event, "ja");
  return `${event.city_ja}${event.place_ja.includes(address) ? "" : address}`;
}

function placeValue(event: EventSummary, lang: Lang): string {
  return lang === "ja"
    ? `${event.place_ja}（${addressBeside(event)}）`
    : `${event.place_en ?? event.place_ja} (${placeText(event, lang)})`;
}

function placeNotes(event: EventSummary, lang: Lang): string[] {
  const words = EVENT_PAGE[lang];
  const reading = event.place_reading ? [`${words.reading}${words.colon}${event.place_reading}`] : [];
  if (isExact(event)) return reading;
  return [...reading, event.position_precision === "unknown" ? words.missing : words.rough];
}

type Row = Omit<FactRow, "notes"> & { notes?: string[] };

export function usualDays(detail: EventDetail, lang: Lang): string | null {
  return detail.rule && editionDays(detail).length < 2 ? ruleText(detail.rule, lang) : null;
}

function daysRow(detail: EventDetail, lang: Lang): Row | null {
  const words = EVENT_PAGE[lang];
  const usual = usualDays(detail, lang);
  return usual ? { key: "days", label: words.days, value: words.usually(usual) } : null;
}

export function alternativeText({ event, occurrences }: EventDetail, lang: Lang): string | null {
  const other = occurrences.find((item) => item.year === event.year && item.alternative_start);
  if (!other?.alternative_start) return null;
  return rangeText(other.alternative_start, other.alternative_end ?? other.alternative_start, lang);
}

function ownRows(detail: EventDetail, lang: Lang): (Row | null)[] {
  const { event } = detail;
  const words = EVENT_PAGE[lang];
  const alternative = alternativeText(detail, lang);
  const isMatsuri = event.type === "matsuri";
  return [
    { key: "place", label: words.place, value: placeValue(event, lang), notes: placeNotes(event, lang) },
    daysRow(detail, lang),
    alternative ? { key: "alternative", label: words.alternative, value: alternative } : null,
    event.highlight_ja
      ? { key: "highlight", label: words.highlight, value: event.highlight_ja, lang: lang === "en" ? "ja" : undefined }
      : null,
    isMatsuri && event.has_fireworks ? { key: "fireworks", label: words.fireworks, value: words.withFireworks } : null,
    isMatsuri ? { key: "scale", label: words.scale, value: SCALE_LABEL[event.scale][lang] } : null,
  ];
}

function sourcedRow(fact: EventDetail["facts"][number], lang: Lang): Row | null {
  const label = FACT_LABEL[fact.key]?.[lang];
  const own = lang === "ja" ? fact.value_ja : fact.value_en;
  const value = own ?? fact.value_ja;
  if (!label || !value) return null;
  const source = lang === "ja" ? fact.source_ja : fact.source_en;
  const words = EVENT_PAGE[lang];
  return {
    key: fact.key,
    label,
    value,
    lang: lang === "en" && !own ? "ja" : undefined,
    notes: source ? [`${words.source}${words.colon}${source}`] : [],
  };
}

export function factRows(detail: EventDetail, lang: Lang): FactRow[] {
  const facts = detail.facts ?? [];
  const sourced = Object.keys(FACT_LABEL).flatMap((key) =>
    facts.filter((fact) => fact.key === key).map((fact) => sourcedRow(fact, lang)),
  );
  return [...ownRows(detail, lang), ...sourced].filter((row) => row !== null).map((row) => ({ notes: [], ...row }));
}

const ASKED: Record<EventSummary["type"], readonly string[]> = {
  matsuri: ["hours", "content", "stalls", "position", "access", "official"],
  fireworks: [
    "launch_time",
    "launch_length",
    "shells",
    "launch_site",
    "viewing_areas",
    "paid_seats",
    "rain_policy",
    "position",
    "access",
    "official",
  ],
};

function knownKeys({ event, facts, texts }: EventDetail): Set<string> {
  const known = new Set(facts.filter((fact) => fact.value_ja || fact.value_en).map((fact) => fact.key));
  const tests: [string, boolean][] = [
    ["content", known.has("main_moments") || Boolean(event.highlight_ja) || texts.some((text) => text.about)],
    ["position", event.position_precision !== "unknown"],
    ["official", Boolean(event.official_url)],
  ];
  for (const [key, isKnown] of tests) if (isKnown) known.add(key);
  return known;
}

function missingDate(event: EventSummary, today: string): string[] {
  const { state } = event;
  if (isOver(event, today)) return ["next"];
  if (state === "month_only") return ["day"];
  return state === "expected" || state === "uncertain" ? ["announcement"] : [];
}

export function unknownKeys(detail: EventDetail, today: string): string[] {
  const { event } = detail;
  if (event.state === "cancelled") return [];
  const known = knownKeys(detail);
  return [...missingDate(event, today), ...ASKED[event.type].filter((key) => !known.has(key))];
}

export function unknownText(detail: EventDetail, lang: Lang, today: string): string | null {
  const names = unknownKeys(detail, today).flatMap((key) => UNKNOWN[key]?.[lang] ?? []);
  if (names.length === 0) return null;
  const text = names.join(EVENT_PAGE[lang].separator);
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function directionsUrl(event: EventSummary): string | null {
  if (event.lat === null || event.lon === null) return null;
  if (isExact(event)) return `https://www.google.com/maps/dir/?api=1&destination=${event.lat},${event.lon}`;
  const query = `${event.place_ja} ${event.prefecture_ja}${addressBeside(event)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
