import type { Lang } from "@/lib/dates";
import { STATE_LABEL } from "@/lib/text";
import type { EventSummary, State } from "@/lib/types";
import { countText } from "../home/area-list";
import { busiestMonth, countStates, monthName, planYear } from "./year";

const LISTED_NAMES = 2;

interface Words {
  index: string;
  indexTitle: string;
  indexLead: string;
  indexDescription: (events: number, prefectures: readonly string[]) => string;
  notCovered: string;
  cities: string;
  wards: string;
  coming: string;
  noneAhead: string;
  only: string;
  list: string;
  map: string;
  calendar: string;
  allEvents: (count: number) => string;
  year: string;
  busyMonths: string;
  noneInMonth: string;
  unknownMonth: string;
  restOfMonth: (month: string, count: number) => string;
  nearby: string;
  otherYears: (year: number) => string;
  covered: string;
  otherAreas: string;
  prefectures: string;
  wholeRegion: (name: string) => string;
}

export const AREAS: Record<Lang, Words> = {
  ja: {
    index: "地域から探す",
    indexTitle: "47都道府県の祭り・花火を地域から探す",
    indexLead:
      "都道府県ごとの掲載件数です。「準備中」の地域は、まだ掲載がありません。祭りがないという意味ではありません。",
    indexDescription: (events, prefectures) =>
      `祭りと花火を都道府県と市区町村から探せます。いまは${prefectures.length > LISTED_NAMES ? `${prefectures.length}都道府県` : prefectures.join("と")}の${events.toLocaleString("ja")}件を掲載しています。`,
    notCovered: "準備中",
    cities: "市区町村",
    wards: "区から探す",
    coming: "これからの予定",
    noneAhead: "この先の予定は、まだ掲載していません。",
    only: "掲載している行事",
    list: "一覧を見る",
    map: "地図で見る",
    calendar: "カレンダーを見る",
    allEvents: (count) => `これからの${count.toLocaleString("ja")}件を一覧で見る`,
    year: "1年の予定",
    busyMonths: "行事が多い月",
    noneInMonth: "この月の掲載はありません",
    unknownMonth: "月が分からない行事",
    restOfMonth: (month, count) => `${month}のほか${count}件`,
    nearby: "近くの市区町村",
    otherYears: (year) => `${year}年以外の日程`,
    covered: "掲載している地域",
    otherAreas: "ほかの地域を見る",
    prefectures: "都道府県",
    wholeRegion: (name) => `${name}をまとめて見る`,
  },
  en: {
    index: "Browse by area",
    indexTitle: "Matsuri and fireworks in Japan by area",
    indexLead:
      "Events listed in each prefecture. “Not covered yet” means we have no listings there so far. It does not mean there are no festivals.",
    indexDescription: (events, prefectures) =>
      `Find matsuri and fireworks by prefecture and city. So far we list ${countText(events, "en")} in ${prefectures.length > LISTED_NAMES ? `${prefectures.length} of 47 prefectures` : prefectures.join(" and ")}.`,
    notCovered: "Not covered yet",
    cities: "Cities and towns",
    wards: "Browse by ward",
    coming: "Coming up",
    noneAhead: "No upcoming events are listed yet.",
    only: "Listed event",
    list: "See the list",
    map: "See on the map",
    calendar: "See the calendar",
    allEvents: (count) => `See all ${count.toLocaleString("en")} upcoming events in the list`,
    year: "The whole year",
    busyMonths: "Busiest months",
    noneInMonth: "Nothing listed this month",
    unknownMonth: "Month not known",
    restOfMonth: (month, count) => `${count} more in ${month}`,
    nearby: "Nearby cities and towns",
    otherYears: (year) => `Dates in years other than ${year}`,
    covered: "Areas covered so far",
    otherAreas: "See other areas",
    prefectures: "Prefectures",
    wholeRegion: (name) => `All of ${name}`,
  },
};

const STATES_EN: Record<State, string> = {
  confirmed: "confirmed",
  expected: "expected from past years or a yearly rule",
  uncertain: "not confirmed",
  month_only: "with only the month known",
  cancelled: "cancelled",
};

export const localName = (area: { name_ja: string; name_en: string }, lang: Lang) =>
  lang === "ja" ? area.name_ja : area.name_en;

export function pageHeading(name: string, lang: Lang, year: number, events: number): string {
  if (lang === "en")
    return events > 1 ? `${name} matsuri and fireworks calendar ${year}` : `${name} matsuri and fireworks`;
  return events > 1 ? `${name}の祭り・花火カレンダー ${year}` : `${name}の祭り・花火${events === 1 ? ` ${year}` : ""}`;
}

export function pageTitle(heading: string, lang: Lang, events: number): string {
  if (events === 0) return `${heading}${lang === "ja" ? "（準備中）" : " (not covered yet)"}`;
  return lang === "ja" ? `${heading}（${countText(events, lang)}）` : `${heading} (${countText(events, lang)})`;
}

function statesText(events: readonly EventSummary[], lang: Lang): string {
  const counts = countStates(events);
  if (lang === "ja")
    return `${counts.map((item) => `${STATE_LABEL[item.state].ja}が${countText(item.events, lang)}`).join("、")}です。`;
  return `Dates: ${counts.map((item) => `${item.events.toLocaleString("en")} ${STATES_EN[item.state]}`).join(", ")}.`;
}

function busiestText(events: readonly EventSummary[], lang: Lang): string {
  const busiest = busiestMonth(planYear(events).months.map((month) => month.length));
  if (!busiest) return "";
  const month = monthName(busiest.month, lang);
  return lang === "ja"
    ? `いちばん多いのは${month}の${countText(busiest.events, lang)}です。`
    : ` ${month} has the most, with ${busiest.events.toLocaleString("en")}.`;
}

function announcedText(events: readonly EventSummary[], lang: Lang): string {
  if (events.some((event) => event.state === "confirmed")) return "";
  return lang === "ja" ? "日にちが発表された行事は、まだありません。" : " None has an announced date yet.";
}

export function yearText(events: readonly EventSummary[], year: number, lang: Lang): string {
  const parts = [busiestText(events, lang), announcedText(events, lang)].join("");
  if (lang === "ja")
    return `${year}年は${events.length.toLocaleString("ja")}件を掲載しています。${parts}${statesText(events, lang)}`;
  return `We list ${countText(events.length, lang)} in ${year}.${parts} ${statesText(events, lang)}`;
}

export function areaDescription(name: string, events: readonly EventSummary[], year: number, lang: Lang): string {
  if (lang === "ja")
    return `${name}の祭り・花火を${events.length.toLocaleString("ja")}件掲載。${year}年の予定を月ごとに、日付の確かさとあわせて見られます。${statesText(events, lang)}`;
  return `${countText(events.length, lang)} in ${name}: matsuri and fireworks in ${year}, month by month, with how certain each date is. ${statesText(events, lang)}`;
}

export function notCoveredText(name: string, lang: Lang): string {
  if (lang === "ja")
    return `${name}はまだ準備中です。掲載している行事はありません。祭りがないという意味ではありません。`;
  return `${name} is not covered yet, so no events are listed. It does not mean there are no festivals here.`;
}

type Names = readonly { name_ja: string; name_en: string }[];

export function regionText(prefectures: Names, events: number, lang: Lang): string {
  const names = prefectures.map((prefecture) => localName(prefecture, lang));
  return lang === "ja"
    ? `いまは${names.join("・")}の${events.toLocaleString("ja")}件を掲載しています。`
    : `So far we list ${countText(events, lang)} in ${new Intl.ListFormat("en").format(names)}.`;
}

const COUNTED = {
  prefecture: { ja: "都道府県", en: "of 47 prefectures" },
  city: { ja: "市区町村", en: "cities and towns" },
};

export function coverageText(areas: Names, kind: keyof typeof COUNTED, events: number, lang: Lang): string {
  const names = areas.map((area) => localName(area, lang));
  if (lang === "ja") {
    const where = names.length > LISTED_NAMES ? `${names.length}${COUNTED[kind].ja}` : names.join("と");
    return `いまは${where}の${events.toLocaleString("ja")}件を掲載しています。`;
  }
  const where =
    names.length > LISTED_NAMES ? `${names.length} ${COUNTED[kind].en}` : new Intl.ListFormat("en").format(names);
  return `So far we list ${countText(events, lang)} in ${where}.`;
}

export const busiestLine = (events: readonly EventSummary[], lang: Lang): string => busiestText(events, lang).trim();
