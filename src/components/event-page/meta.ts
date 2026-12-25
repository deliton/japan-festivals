import type { Lang } from "@/lib/dates";
import { eventName, isNamedAfterPlace, placeText, STATE_LABEL, whenText } from "@/lib/text";
import type { EventSummary, State } from "@/lib/types";
import { EVENT_PAGE } from "./copy";
import { isOver } from "./dates";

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

const townOf = (event: EventSummary, lang: Lang): string =>
  isNamedAfterPlace(event) ? placeText({ ...event, address_ja: null }, lang) : event[`city_${lang}`];

export function pageTitle(event: EventSummary, lang: Lang): string {
  const name = eventName(event, lang);
  const state = STATE_LABEL[event.state][lang];
  const isDated = event.start_date !== null || event.month !== null;
  const when = isDated ? whenText(event, lang) : "";
  if (lang === "ja") return `${name}（${townOf(event, lang)}）｜${[state, when].filter(Boolean).join(" ")}`;
  return `${name} (${townOf(event, lang)}) | ${[state, when].filter(Boolean).join(": ")}`;
}

export function pageDescription(event: EventSummary, lang: Lang, today: string): string {
  const certainty =
    event.state !== "cancelled" && isOver(event, today) ? EVENT_PAGE[lang].over : CERTAINTY[event.state][lang];
  const name = eventName(event, lang);
  if (lang === "ja") {
    const place = name.includes(event.place_ja) ? placeText(event, lang) : `${event.city_ja}・${event.place_ja}`;
    return `${name}（${place}）。${whenText(event, lang)}。${certainty}`;
  }
  const place = event.place_en ?? event.place_ja;
  return `${name}, ${name.includes(place) ? "" : `${place}, `}${placeText(event, lang)}, Japan. ${capital(whenText(event, lang))}. ${certainty}`;
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
