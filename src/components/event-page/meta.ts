import type { Lang } from "@/lib/dates";
import { eventName, fullPlaceText, isNamedAfterPlace, placeText, STATE_LABEL, whenText } from "@/lib/text";
import { isOver } from "@/lib/edition";
import type { EventDetail, EventSummary, Occurrence, State } from "@/lib/types";
import { EVENT_PAGE } from "./copy";
import { plainWhen } from "./dates";

const CERTAINTY: Record<State, Record<Lang, string>> = {
  confirmed: { ja: "日付は発表されています。", en: "The date has been announced." },
  expected: {
    ja: "日付は例年の見込みで、まだ発表されていません。出かける前に公式情報を確認してください。",
    en: "The date is what we expect from other years and is not announced yet. Check official information before you go.",
  },
  uncertain: {
    ja: "この日付は確認できていません。変更や中止の可能性があります。",
    en: "We could not confirm this date. It may change or be cancelled.",
  },
  month_only: { ja: "日にちはまだ分かりません。", en: "The day is not known yet." },
  cancelled: { ja: "この回は中止になりました。", en: "This edition was cancelled." },
};

const MANY: Partial<Record<State, string>> = {
  confirmed: "These dates have been announced.",
  expected:
    "These dates are what we expect from other years and are not announced yet. Check official information before you go.",
  uncertain: "We could not confirm these dates. They may change or be cancelled.",
};

const LISTED = 4;
const LONGEST_OPENING: Record<Lang, number> = { ja: 80, en: 200 };

const townOf = (event: EventSummary, lang: Lang): string =>
  isNamedAfterPlace(event) ? placeText({ ...event, address_ja: null }, lang) : event[`city_${lang}`];

export function pageTitle(event: EventSummary, lang: Lang, ahead: readonly Occurrence[] = []): string {
  const name = eventName(event, lang);
  const state = STATE_LABEL[event.state][lang];
  const isDated = event.start_date !== null || event.month !== null;
  const others = ahead.length > 1 ? EVENT_PAGE[lang].andOthers : "";
  const when = isDated ? `${whenText(event, lang)}${others}` : "";
  if (lang === "ja") return `${name}（${townOf(event, lang)}）｜${[state, when].filter(Boolean).join(" ")}`;
  return `${name} (${townOf(event, lang)}) | ${[state, when].filter(Boolean).join(": ")}`;
}

function daysText(event: EventSummary, lang: Lang, ahead: readonly Occurrence[]): string {
  if (ahead.length < 2) return whenText(event, lang);
  const words = EVENT_PAGE[lang];
  const texts = ahead.slice(0, LISTED).map((day, index) => {
    const isSameYear = index > 0 && day.year === ahead[index - 1]?.year;
    const text = isSameYear ? plainWhen(day, lang) : whenText(day, lang);
    if (day.state === event.state) return text;
    const state = STATE_LABEL[day.state][lang];
    return lang === "ja" ? `${text}（${state}）` : `${text} (${state})`;
  });
  return `${texts.join(words.listed)}${ahead.length > LISTED ? words.andOthers : ""}`;
}

function certaintyText(event: EventSummary, lang: Lang, today: string, isMany: boolean): string {
  if (event.state !== "cancelled" && isOver(event, today)) return EVENT_PAGE[lang].over;
  return (lang === "en" && isMany && MANY[event.state]) || CERTAINTY[event.state][lang];
}

function knownAs(event: EventSummary, lang: Lang): string {
  const name = eventName(event, lang);
  const other = lang === "ja" ? event.reading : event.name_ja.replace(/（.*$/, "");
  if (!other || name.includes(other) || isNamedAfterPlace(event)) return name;
  return lang === "ja" ? `${name}（${other}）` : `${name} (${other})`;
}

function whereText(event: EventSummary, lang: Lang): string {
  const full = fullPlaceText(event, lang);
  const place = lang === "ja" ? event.place_ja : (event.place_en ?? event.place_ja);
  if (eventName(event, lang).includes(place)) return full;
  return lang === "ja" ? `${event.prefecture_ja}${event.city_ja}・${place}` : `${place}, ${full}`;
}

function openingText(texts: EventDetail["texts"], lang: Lang): string {
  const about = texts.find((text) => text.lang === lang && text.origin !== "copied")?.about ?? "";
  const [opening = ""] = about.match(lang === "ja" ? /^[^。\n]+。/ : /^[^\n]+?[.!?](?=\s|$)/) ?? [];
  return opening.length <= LONGEST_OPENING[lang] ? opening : "";
}

export function pageDescription(
  { event, texts }: Pick<EventDetail, "event" | "texts">,
  lang: Lang,
  today: string,
  ahead: readonly Occurrence[] = [],
): string {
  const certainty = certaintyText(event, lang, today, ahead.length > 1);
  const when = daysText(event, lang, ahead);
  const opening = openingText(texts, lang);
  if (lang === "ja") return `${knownAs(event, lang)}。${whereText(event, lang)}。${when}。${certainty}${opening}`;
  const facts = `${knownAs(event, lang)}, ${whereText(event, lang)}. ${capital(when)}. ${certainty}`;
  return [facts, opening].filter(Boolean).join(" ");
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
