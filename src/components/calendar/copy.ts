import { type Lang, MONTHS_EN, monthText, rangeText } from "@/lib/dates";
import { withoutYear } from "../event/when";

export const monthName = (month: string, lang: Lang): string => {
  const number = Number(month.slice(5));
  return lang === "ja" ? `${number}月` : (MONTHS_EN[number - 1] ?? month);
};

export const MONTH_SIGN: Record<Lang, (month: string) => { name: string; unit?: string }> = {
  ja: (month) => ({ name: String(Number(month.slice(5))), unit: "月" }),
  en: (month) => ({ name: monthName(month, "en") }),
};

export const fullMonth = (month: string, lang: Lang): string =>
  monthText(Number(month.slice(0, 4)), Number(month.slice(5)), lang);

export const dayTitle = (day: string, lang: Lang): string => withoutYear(rangeText(day, day, lang), lang);

interface CalendarWords {
  heading: (month: string, area: string | null) => string;
  title: (month: string, area: string | null) => string;
  description: (month: string, area: string | null, count: string, states: string) => string;
  scope: string;
  near: string;
  all: string;
  legend: string;
  previousMonth: (month: string) => string;
  nextMonth: (month: string) => string;
  chooseMonth: string;
  loading: string;
  noPlaces: string;
  everywhere: string;
  undated: (month: string, count: number) => string;
  previousDay: string;
  nextDay: string;
  cancelled: (count: number) => string;
  noDay: string;
  noDate: string;
  onlyOne: (month: string, area: string | null) => string;
  notConfirmed: string;
  noneThatDay: string;
  nextIs: (day: string, count: string) => string;
  open: (day: string) => string;
  noneNear: string;
  showAll: string;
  more: (count: number) => string;
  fromPlaces: string;
  failed: string;
  retry: string;
  list: string;
}

export const CALENDAR: Record<Lang, CalendarWords> = {
  ja: {
    heading: (month, area) => `${area ? `${area} ` : ""}${month}の祭り・花火`,
    title: (month, area) => `${area ? `${area}の` : ""}祭り・花火カレンダー ${month}`,
    description: (month, area, count, states) =>
      `${month}の${area ? `${area}の` : ""}祭りと花火${count}を、日ごとのカレンダーで掲載しています。${states}`,
    scope: "表示する範囲",
    near: "近く",
    all: "全国",
    legend: "カレンダーの見かた",
    previousMonth: (month) => `前の月、${month}`,
    nextMonth: (month) => `次の月、${month}`,
    chooseMonth: "月を選ぶ",
    loading: "読み込み中",
    noPlaces: "場所が未設定なので、全国を表示しています。",
    everywhere: "全国の予定を表示しています。",
    undated: (month, count) => `${month}・日にち未定 ${count}件`,
    previousDay: "前の予定がある日",
    nextDay: "次の予定がある日",
    cancelled: (count) => `中止${count}件`,
    noDay: "この月に、これからの予定はありません。",
    noDate: "日にちの決まった予定は、まだありません。",
    onlyOne: (month, area) => `${area ? `${area}の` : ""}${month}の予定は、この1件だけです。`,
    notConfirmed: "日程は未確認です。",
    noneThatDay: "この日の予定はありません。",
    nextIs: (day, count) => `次は${day}で、${count}あります。`,
    open: (day) => `${day}を開く`,
    noneNear: "設定した場所の近くには、まだ掲載中の予定がありません。",
    showAll: "全国の予定を見る",
    more: (count) => `ほか${count}件を表示`,
    fromPlaces: "設定した場所から",
    failed: "カレンダーを読み込めませんでした",
    retry: "もう一度読み込む",
    list: "一覧を見る",
  },
  en: {
    heading: (month, area) => `${area ? `${area}: ` : ""}${month} matsuri and fireworks`,
    title: (month, area) => `${area ? `${area} matsuri` : "Matsuri"} and fireworks calendar, ${month}`,
    description: (month, area, count, states) =>
      `Matsuri and fireworks${area ? ` in ${area}` : ""} in ${month}, day by day: ${count} listed. ${states}`,
    scope: "Area shown",
    near: "Near me",
    all: "All Japan",
    legend: "How to read the calendar",
    previousMonth: (month) => `Previous month, ${month}`,
    nextMonth: (month) => `Next month, ${month}`,
    chooseMonth: "Choose a month",
    loading: "Loading",
    noPlaces: "You have not set any places, so this shows all Japan.",
    everywhere: "Showing all Japan.",
    undated: (month, count) => `${count} in ${month}, day not set`,
    previousDay: "Previous day with events",
    nextDay: "Next day with events",
    cancelled: (count) => `${count} cancelled`,
    noDay: "Nothing more is listed for this month.",
    noDate: "No event has a set day yet.",
    onlyOne: (month, area) => `This is the only event listed ${area ? `in ${area} ` : ""}for ${month}.`,
    notConfirmed: "Its date is not confirmed.",
    noneThatDay: "Nothing is listed on this day.",
    nextIs: (day, count) => `Next is ${day}, with ${count}.`,
    open: (day) => `Open ${day}`,
    noneNear: "Nothing is listed near your places yet.",
    showAll: "See all Japan",
    more: (count) => `Show ${count} more`,
    fromPlaces: "From your places: ",
    failed: "The calendar could not be loaded",
    retry: "Load again",
    list: "See the list",
  },
};

export function statesText(states: readonly { label: string; count: number }[], lang: Lang): string {
  if (states.length === 0) return "";
  if (lang === "ja") return `${states.map(({ label, count }) => `${label}が${count}件`).join("、")}です。`;
  return `${states.map(({ label, count }) => `${label}: ${count}`).join(", ")}.`;
}
