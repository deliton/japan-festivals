import type { Lang } from "@/lib/dates";
import { daysAhead } from "@/lib/edition";
import { eventName } from "@/lib/text";
import type { EventDetail, EventText } from "@/lib/types";
import { EVENT_PAGE } from "./copy";
import { factRows, unknownText } from "./facts";
import { pageDescription } from "./meta";
import { pastRows } from "./past";

const named = (label: string, value: string, lang: Lang): string => `- ${label}${EVENT_PAGE[lang].colon}${value}`;

function factLines(detail: EventDetail, lang: Lang): string[] {
  return factRows(detail, lang).map(({ label, value, notes }) => named(label, [value, ...notes].join(" / "), lang));
}

function pastLine(detail: EventDetail, lang: Lang): string[] {
  const words = EVENT_PAGE[lang];
  const rows = pastRows(detail, lang).map(({ label, text }) => `${label} ${text}`);
  return rows.length > 0 ? [named(words.past, rows.join(words.listed), lang)] : [];
}

function sourceLine({ sources }: EventDetail, lang: Lang): string[] {
  const words = EVENT_PAGE[lang];
  const names = new Set(sources.map((source) => (lang === "ja" ? source.name_ja : source.name_en)));
  return names.size > 0 ? [named(words.sources, [...names].join(words.separator), lang)] : [];
}

function creditText({ origin, source_name, source_url, licence }: EventText, lang: Lang): string {
  const words = EVENT_PAGE[lang];
  return origin === "own" ? "" : `${words.textCredits}${words.colon}${source_name} ${source_url} (${licence})`;
}

function storyText({ texts }: EventDetail, lang: Lang): string[] {
  const text = texts.find((own) => own.lang === lang);
  return text ? [text.about ?? "", text.history ?? "", creditText(text, lang)].filter(Boolean) : [];
}

export function plainFestival(detail: EventDetail, lang: Lang, today: string): string {
  const unknown = unknownText(detail, lang, today);
  const facts = [
    ...factLines(detail, lang),
    ...pastLine(detail, lang),
    ...(unknown ? [named(EVENT_PAGE[lang].unknown, unknown, lang)] : []),
    ...sourceLine(detail, lang),
  ];
  return [
    `## ${eventName(detail.event, lang)}`,
    pageDescription(detail, lang, today, daysAhead(detail, today)),
    facts.join("\n"),
    ...storyText(detail, lang),
  ].join("\n\n");
}
