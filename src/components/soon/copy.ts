import { type Lang, monthText, rangeText } from "@/lib/dates";
import { eventName, STATE_LABEL, whenText } from "@/lib/text";
import type { EventSummary, State } from "@/lib/types";
import { rowWhen, type StateCount } from "../areas/year";
import { countText } from "../home/area-list";
import type { Days, Period } from "./days";

interface PeriodWords {
  trail: string;
  link: string;
  heading: (place: string) => string;
  highlights: string;
  next: string;
  noneNext: string;
  regions: string;
  prefectures: string;
  cities: string;
}

export const SOON: Record<Period, Record<Lang, PeriodWords>> = {
  week: {
    ja: {
      trail: "今週",
      link: "今週の祭り・花火",
      heading: (place) => `${place}の今週の祭り・花火`,
      highlights: "今週の予定",
      next: "その次の7日間",
      noneNext: "その次の7日間の掲載は、まだありません。",
      regions: "地方ごとの今週",
      prefectures: "都道府県ごとの今週",
      cities: "市区町村ごとの今週",
    },
    en: {
      trail: "This week",
      link: "Matsuri and fireworks this week",
      heading: (place) => `Matsuri and fireworks in ${place} this week`,
      highlights: "On this week",
      next: "The seven days after",
      noneNext: "Nothing is listed for the seven days after yet.",
      regions: "This week by region",
      prefectures: "This week by prefecture",
      cities: "This week by city",
    },
  },
  weekend: {
    ja: {
      trail: "今週末",
      link: "今週末の祭り・花火",
      heading: (place) => `${place}の今週末の祭り・花火`,
      highlights: "今週末の予定",
      next: "次の週末",
      noneNext: "次の週末の掲載は、まだありません。",
      regions: "地方ごとの今週末",
      prefectures: "都道府県ごとの今週末",
      cities: "市区町村ごとの今週末",
    },
    en: {
      trail: "This weekend",
      link: "Matsuri and fireworks this weekend",
      heading: (place) => `Matsuri and fireworks in ${place} this weekend`,
      highlights: "On this weekend",
      next: "Next weekend",
      noneNext: "Nothing is listed for next weekend yet.",
      regions: "This weekend by region",
      prefectures: "This weekend by prefecture",
      cities: "This weekend by city",
    },
  },
};

interface Words {
  japan: string;
  before: string;
  all: (count: number) => string;
  main: (shown: number) => string;
  rest: (count: number) => string;
  later: string;
  undated: (count: number, month: string) => string;
  list: string;
  eachPrefecture: string;
  whole: (place: string) => string;
}

export const SOON_PAGE: Record<Lang, Words> = {
  ja: {
    japan: "全国",
    before: "週末の前",
    all: (count) => `${count}件を日付順に`,
    main: (shown) => `主な${shown}件を日付順に`,
    rest: (count) => `${count.toLocaleString("ja")}件すべてを一覧で見る`,
    later: "この先の予定",
    undated: (count, month) => `ほかに${count}件が${month}に開かれる見込みですが、日にちはまだ分かりません。`,
    list: "一覧で見る",
    eachPrefecture: "都道府県ごとに見る",
    whole: (place) => `${place}の1年の祭り・花火`,
  },
  en: {
    japan: "Japan",
    before: "Before the weekend",
    all: (count) => `All ${count} by date`,
    main: (shown) => `The main ${shown} by date`,
    rest: (count) => `See all ${count.toLocaleString("en")} in the list`,
    later: "Coming up later",
    undated: (count, month) =>
      count === 1
        ? `One more is expected in ${month}, but its day is not known yet.`
        : `${count} more are expected in ${month}, but their days are not known yet.`,
    list: "See the list",
    eachPrefecture: "See each prefecture",
    whole: (place) => `Matsuri and fireworks in ${place} all year`,
  },
};

const STATES_JA: Record<State, string> = {
  confirmed: "日程が発表されているもの",
  expected: "例年からの見込み",
  uncertain: "日程を確認できていないもの",
  month_only: "日にちが分からないもの",
  cancelled: "中止",
};
const STATES_EN: Record<State, string> = {
  confirmed: "with an announced date",
  expected: "expected from other years, not announced",
  uncertain: "with a date we could not confirm",
  month_only: "with only the month known",
  cancelled: "cancelled",
};

export const daysText = ({ from, to }: Days, lang: Lang): string => rangeText(from, to, lang);

export function countSentence(place: string, days: Days, total: number, lang: Lang): string {
  const when = daysText(days, lang);
  if (lang === "ja") {
    if (total === 0)
      return `${when}、${place}の祭り・花火の掲載はありません。まだ載っていない祭りがあるかもしれません。`;
    return `${when}、${place}の祭り・花火の掲載は${total.toLocaleString("ja")}件です。`;
  }
  if (total === 0)
    return `We list no matsuri or fireworks in ${place} for ${when}. There may be some that we do not have yet.`;
  return `We list ${countText(total, lang)} in ${place} for ${when}.`;
}

export function statesText(states: readonly StateCount[], lang: Lang): string {
  if (states.length === 0) return "";
  if (lang === "ja") return `${states.map((item) => `${STATES_JA[item.state]}が${item.events}件`).join("、")}です。`;
  return `The dates: ${states.map((item) => `${item.events} ${STATES_EN[item.state]}`).join(", ")}.`;
}

const LIKELY: Record<Lang, string> = {
  ja: "発表か例年の見込みがあるものでは、",
  en: "The next one with an announced or expected date is ",
};
const FIRST: Record<Lang, string> = { ja: "この先でいちばん近いのは、", en: "The next one listed is " };

export interface Sentence {
  id: number;
  before: string;
  name: string;
  isJapanese: boolean;
  after: string;
}

const named = (event: EventSummary, lang: Lang) => {
  const name = eventName(event, lang);
  return { id: event.occurrence_id, name, isJapanese: lang === "ja" || name === event.name_ja };
};

export function nearestSentences(events: readonly EventSummary[], lang: Lang): Sentence[] {
  return events.map((event, index) => {
    const start = (index === 0 ? FIRST : LIKELY)[lang];
    const state = STATE_LABEL[event.state][lang];
    const when = whenText(event, lang);
    const said =
      lang === "ja"
        ? { before: `${start}${when}の「`, after: `」（${event.city_ja}・${state}）です。` }
        : { before: start, after: ` in ${event.city_en}, ${when} (${state.toLowerCase()}).` };
    return { ...named(event, lang), ...said };
  });
}

export function venueText(event: EventSummary, lang: Lang): string {
  if (lang === "ja") return [event.city_ja, event.place_ja].filter(Boolean).join("・");
  return [event.place_en ?? event.place_ja, event.city_en].filter(Boolean).join(", ");
}

export function mainSentences(events: readonly EventSummary[], lang: Lang): Sentence[] {
  const last = events.length - 1;
  return events.map((event, index) => {
    const state = STATE_LABEL[event.state][lang];
    const when = rowWhen(event, lang);
    const venue = venueText(event, lang);
    const said =
      lang === "ja"
        ? {
            before: `${index === 0 ? "主なものは、" : ""}${when}の「`,
            after: `」（${venue}、${state}）${index === last ? "です。" : "、"}`,
          }
        : {
            before: index === 0 ? "The main ones: " : "",
            after: ` (${venue}), ${when}, ${state.toLowerCase()}${index === last ? "." : ";"}`,
          };
    return { ...named(event, lang), ...said };
  });
}

export const plainText = (sentences: readonly Sentence[], lang: Lang): string =>
  sentences.map(({ before, name, after }) => `${before}${name}${after}`).join(lang === "ja" ? "" : " ");

export function monthsText({ from, to }: Days, lang: Lang): string {
  const [first, last] = [from, to].map((day) => monthText(Number(day.slice(0, 4)), Number(day.slice(5, 7)), lang)) as [
    string,
    string,
  ];
  return first === last ? first : `${first}${lang === "ja" ? "か" : " or "}${last}`;
}
