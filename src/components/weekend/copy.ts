import { type Lang, rangeText } from "@/lib/dates";
import { eventName, STATE_LABEL, whenText } from "@/lib/text";
import type { EventSummary, State } from "@/lib/types";
import { countStates } from "../areas/year";
import { countText } from "../home/area-list";
import type { Days } from "./days";

interface Words {
  japan: string;
  trail: string;
  link: string;
  heading: (place: string) => string;
  highlights: string;
  all: (count: number) => string;
  next: string;
  noneNext: string;
  later: string;
  undated: (count: number, month: string) => string;
  prefectures: string;
  cities: string;
  list: string;
  whole: (place: string) => string;
}

export const WEEKEND: Record<Lang, Words> = {
  ja: {
    japan: "全国",
    trail: "今週末",
    link: "今週末の祭り・花火",
    heading: (place) => `${place}の今週末の祭り・花火`,
    highlights: "今週末の予定",
    all: (count) => `${count}件を日付順に`,
    next: "次の週末",
    noneNext: "次の週末の掲載は、まだありません。",
    later: "この先の予定",
    undated: (count, month) => `ほかに${count}件が${month}に開かれる見込みですが、日にちはまだ分かりません。`,
    prefectures: "都道府県ごとの今週末",
    cities: "市区町村ごとの今週末",
    list: "一覧で見る",
    whole: (place) => `${place}の1年の祭り・花火`,
  },
  en: {
    japan: "Japan",
    trail: "This weekend",
    link: "Matsuri and fireworks this weekend",
    heading: (place) => `Matsuri and fireworks in ${place} this weekend`,
    highlights: "On this weekend",
    all: (count) => `All ${count} by date`,
    next: "Next weekend",
    noneNext: "Nothing is listed for next weekend yet.",
    later: "Coming up later",
    undated: (count, month) =>
      count === 1
        ? `One more is expected in ${month}, but its day is not known yet.`
        : `${count} more are expected in ${month}, but their days are not known yet.`,
    prefectures: "This weekend by prefecture",
    cities: "This weekend by city",
    list: "See the list",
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

function statesText(events: readonly EventSummary[], lang: Lang): string {
  const counts = countStates(events);
  if (lang === "ja") return `${counts.map((item) => `${STATES_JA[item.state]}が${item.events}件`).join("、")}です。`;
  return `${counts.map((item) => `${item.events} ${STATES_EN[item.state]}`).join(", ")}.`;
}

export function weekendText(place: string, days: Days, events: readonly EventSummary[], lang: Lang): string {
  const when = daysText(days, lang);
  if (lang === "ja") {
    if (events.length === 0)
      return `${when}、${place}の祭り・花火の掲載はありません。まだ載っていない祭りがあるかもしれません。`;
    return `${when}、${place}の祭り・花火の掲載は${events.length}件です。${statesText(events, lang)}`;
  }
  if (events.length === 0)
    return `We list no matsuri or fireworks in ${place} for ${when}. There may be some that we do not have yet.`;
  return `We list ${countText(events.length, lang)} in ${place} for ${when}: ${statesText(events, lang)}`;
}

export function nearestText(event: EventSummary, lang: Lang): string {
  const name = eventName(event, lang);
  const state = STATE_LABEL[event.state][lang];
  const when = whenText(event, lang);
  if (lang === "ja") return `この先でいちばん近いのは、${when}の「${name}」（${event.city_ja}・${state}）です。`;
  return `The next one listed is ${name} in ${event.city_en}, ${when} (${state.toLowerCase()}).`;
}
