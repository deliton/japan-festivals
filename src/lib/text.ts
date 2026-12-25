import { type Lang, MONTHS_EN, monthText, rangeText } from "./dates";
import type { EventImage, EventSummary, ImageKind, Rule, State } from "./types";

export const STATE_LABEL: Record<State, Record<Lang, string>> = {
  confirmed: { ja: "日程確定", en: "Date confirmed" },
  expected: { ja: "例年の見込み", en: "Expected date" },
  uncertain: { ja: "日程未確認", en: "Date not confirmed" },
  month_only: { ja: "日にち未定", en: "Day not set" },
  cancelled: { ja: "中止", en: "Cancelled" },
};

const ORDINAL_EN: Record<number, string> = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", [-1]: "last" };
const WEEKDAY_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WEEKDAY_JA = ["月曜", "火曜", "水曜", "木曜", "金曜", "土曜", "日曜"];

const nthJa = (nth: number) => (nth === -1 ? "最終" : `第${nth}`);

function fixedText(rule: Rule, lang: Lang): string {
  const { month, day, length } = rule;
  if (lang === "ja") return length === 1 ? `毎年${month}月${day}日` : `毎年${month}月${day}日から${length}日間`;
  const start = `${MONTHS_EN[month! - 1]} ${day}`;
  return length === 1 ? `${start} every year` : `${length} days from ${start} every year`;
}

function weekdayText(rule: Rule, lang: Lang): string {
  const two = rule.length === 2;
  if (lang === "ja") return `${rule.month}月の${nthJa(rule.nth!)}${WEEKDAY_JA[rule.weekday!]}${two ? "とその翌日" : ""}`;
  const base = `the ${ORDINAL_EN[rule.nth!]} ${WEEKDAY_EN[rule.weekday!]} of ${MONTHS_EN[rule.month! - 1]}`;
  return two ? `${base} and the day after` : base;
}

const OFFSET_JA: Record<string, string> = {
  "0:1": "スポーツの日", "-1:1": "スポーツの日の前日", "-2:1": "スポーツの日の前々日",
  "-1:2": "スポーツの日とその前日", "-2:2": "スポーツの日の直前の土曜と日曜", "-2:3": "スポーツの日までの3連休",
};
const OFFSET_EN: Record<string, string> = {
  "0:1": "Sports Day (second Monday of October)", "-1:1": "the day before Sports Day",
  "-2:1": "the Saturday before Sports Day", "-1:2": "Sports Day and the day before",
  "-2:2": "the Saturday and Sunday before Sports Day", "-2:3": "the three-day Sports Day weekend",
};

export function ruleText(rule: Rule, lang: Lang): string | null {
  const month = rule.month ? MONTHS_EN[rule.month - 1] : "";
  const offset = `${rule.first_offset}:${rule.length}`;
  switch (rule.kind) {
    case "fixed_date":
      return fixedText(rule, lang);
    case "nth_weekday":
      return weekdayText(rule, lang);
    case "weekend_of_nth_sunday":
      return lang === "ja"
        ? `${rule.month}月の${nthJa(rule.nth!)}日曜とその前日`
        : `the ${ORDINAL_EN[rule.nth!]} Sunday of ${month} and the day before`;
    case "nearest_sunday":
      return lang === "ja" ? `${rule.month}月${rule.day}日に近い日曜` : `the Sunday nearest ${month} ${rule.day}`;
    case "nearest_weekend":
      return lang === "ja"
        ? `${rule.month}月${rule.day}日に近い日曜とその前日`
        : `the Sunday nearest ${month} ${rule.day} and the day before`;
    case "sports_day":
      return (lang === "ja" ? OFFSET_JA : OFFSET_EN)[offset] ?? null;
    case "first_horse_day":
      return lang === "ja" ? `${rule.month}月の初午の日` : `the first Day of the Horse in ${month}`;
    case "setsubun":
      return lang === "ja" ? "節分の日" : "Setsubun, the day before spring begins";
    default:
      return null;
  }
}

export const BASIS_TEXT: Record<string, Record<Lang, string>> = {
  announcement: { ja: "主催者の発表", en: "Announced by the organiser" },
  shrine: { ja: "神社の年間行事", en: "The shrine's own yearly calendar" },
  ward_office: { ja: "区役所の案内", en: "The ward office's page" },
  two_sources: { ja: "二つの情報源が一致", en: "Two sources agree" },
  independent_list: { ja: "個人がまとめた祭り一覧", en: "A festival list kept by an individual" },
  past_dates: { ja: "過去の開催日からの推定", en: "Worked out from past dates" },
  registry: { ja: "神社庁の登録情報のみ", en: "Only the shrine registry entry" },
  last_known_date: { ja: "直近の開催日のみ", en: "Only the last known date" },
  none: { ja: "根拠なし", en: "No basis found" },
};

export function warningText(event: EventSummary, rule: Rule | null, lang: Lang): string | null {
  const usual = rule ? ruleText(rule, lang) : null;
  if (event.state === "expected") {
    return lang === "ja"
      ? `主催者の発表はまだありません。${usual ? `例年は${usual}です。` : ""}出かける前に公式情報を確認してください。`
      : `The organiser has not announced this date yet. ${usual ? `It is usually held on ${usual}. ` : ""}Check official information before you go.`;
  }
  if (event.state === "uncertain") {
    return lang === "ja"
      ? "この日程は確認できていません。変更や中止の可能性があります。"
      : "We could not confirm this date. It may change or be cancelled.";
  }
  if (event.state === "month_only") {
    if (!event.month) return lang === "ja" ? "開催日はまだ分かりません。" : "The date is not known yet.";
    return lang === "ja"
      ? `${event.month}月に開かれる見込みですが、日にちはまだ分かりません。`
      : `Expected in ${MONTHS_EN[event.month - 1]}. The day is not known yet.`;
  }
  return null;
}

export function whenText(event: EventSummary, lang: Lang): string {
  if (event.start_date && event.end_date) {
    const text = rangeText(event.start_date, event.end_date, lang);
    if (event.state !== "uncertain") return text;
    return lang === "ja" ? `${text}ごろ` : `around ${text}`;
  }
  if (event.month) return monthText(event.year, event.month, lang);
  return lang === "ja" ? "日程不明" : "Date unknown";
}

export function eventName(event: EventSummary, lang: Lang): string {
  if (lang === "ja") return event.title_ja || event.category !== "shrine" ? event.name_ja : `${event.name_ja}の祭り`;
  if (event.name_en) return event.name_en;
  const place = event.place_en ?? event.place_ja;
  if (event.title_en) return `${place} ${event.title_en}`;
  return event.category === "shrine" && !event.title_ja ? `Festival at ${place}` : event.name_ja;
}

export function placeText(event: EventSummary, lang: Lang): string {
  if (lang === "ja") return `${event.city_ja}${event.address_ja ?? ""}`;
  return [event.town_en, event.city_en].filter(Boolean).join(", ");
}

export const TYPE_LABEL = {
  matsuri: { ja: "祭り", en: "Matsuri" },
  fireworks: { ja: "花火", en: "Fireworks" },
} as const;

const IMAGE_LABEL: Record<Exclude<ImageKind, "event">, { ja: string; en: string }> = {
  organiser: { ja: "主催者提供", en: "From the organiser" },
  visitor: { ja: "みんなの写真", en: "Visitor photo" },
  place: { ja: "会場の写真", en: "Photo of the place" },
  illustration: { ja: "イラスト", en: "Illustration" },
};
const PLACE_LABEL: Record<string, { ja: string; en: string }> = {
  shrine: { ja: "神社の写真", en: "Photo of the shrine" },
  temple: { ja: "お寺の写真", en: "Photo of the temple" },
};

export function imageLabel(image: EventImage, event: EventSummary, lang: Lang): string | null {
  if (image.kind === "event") return null;
  const label = (image.kind === "place" && PLACE_LABEL[event.place_kind]) || IMAGE_LABEL[image.kind];
  return image.kind === "visitor" && image.taken_year ? `${label[lang]} (${image.taken_year})` : label[lang];
}
