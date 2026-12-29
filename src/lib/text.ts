import { type Lang, MONTHS_EN, monthText, rangeText } from "./dates";
import { must } from "./must";
import type { Dated, EventImage, EventSummary, ImageKind, Rule, State } from "./types";

export const STATE_LABEL: Record<State, Record<Lang, string>> = {
  confirmed: { ja: "日程確定", en: "Date confirmed" },
  expected: { ja: "例年の見込み", en: "Expected date" },
  uncertain: { ja: "日程未確認", en: "Date not confirmed" },
  month_only: { ja: "日にち未定", en: "Day not set" },
  cancelled: { ja: "中止", en: "Cancelled" },
};

const ORDINAL_EN: Record<number, string> = {
  1: "first",
  2: "second",
  3: "third",
  4: "fourth",
  5: "fifth",
  [-1]: "last",
};
const WEEKDAY_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WEEKDAY_JA = ["月曜", "火曜", "水曜", "木曜", "金曜", "土曜", "日曜"];

const SUNDAY = 6;

const nthJa = (nth: number) => (nth === -1 ? "最終" : `第${nth}`);

type RuleField = "month" | "day" | "nth" | "weekday";
type RuleWriter = (rule: Rule) => string | null;

const field = (rule: Rule, name: RuleField) => must(rule[name], `rule ${name}`);
const monthEn = (rule: Rule) => MONTHS_EN[field(rule, "month") - 1];
const nthEn = (rule: Rule) => ORDINAL_EN[field(rule, "nth")];

function fixedJa(rule: Rule): string {
  const start = `${rule.every_years > 1 ? "" : "毎年"}${rule.month}月${rule.day}日`;
  return rule.length === 1 ? start : `${start}から${rule.length}日間`;
}

function fixedEn(rule: Rule): string {
  const start = `${monthEn(rule)} ${rule.day}`;
  const days = rule.length === 1 ? start : `${rule.length} days from ${start}`;
  return rule.every_years > 1 ? days : `${days} every year`;
}

function weekdayJa(rule: Rule): string {
  return spanJa(rule, `${rule.month}月の${nthJa(field(rule, "nth"))}${WEEKDAY_JA[field(rule, "weekday")]}`);
}

function weekdayEn(rule: Rule): string {
  return spanEn(rule, `the ${nthEn(rule)} ${WEEKDAY_EN[field(rule, "weekday")]} of ${monthEn(rule)}`);
}

function spanJa(rule: Rule, day: string): string {
  const [before, days] = [-(rule.first_offset ?? 0), rule.length];
  if (before === 0) return days === 1 ? day : days === 2 ? `${day}とその翌日` : `${day}から${days}日間`;
  if (before === days - 1) return days === 2 ? `${day}とその前日` : `${day}までの${days}日間`;
  return days === 1 ? `${day}の${before}日前` : `${day}の${before}日前から${days}日間`;
}

function spanEn(rule: Rule, day: string): string {
  const [before, days] = [-(rule.first_offset ?? 0), rule.length];
  const back = before === 1 ? "the day before" : `${before} days before`;
  if (before === 0) return days === 1 ? day : days === 2 ? `${day} and the day after` : `the ${days} days from ${day}`;
  if (before === days - 1) return days === 2 ? `${day} and the day before` : `the ${days} days up to ${day}`;
  return days === 1 ? `${back} ${day}` : `the ${days} days from ${back} ${day}`;
}

const OFFSET_JA: Record<string, string> = {
  "0:1": "スポーツの日",
  "-1:1": "スポーツの日の前日",
  "-2:1": "スポーツの日の前々日",
  "-8:1": "スポーツの日の8日前の日曜",
  "-1:2": "スポーツの日とその前日",
  "-2:2": "スポーツの日の直前の土曜と日曜",
  "-2:3": "スポーツの日までの3連休",
};
const OFFSET_EN: Record<string, string> = {
  "0:1": "Sports Day (second Monday of October)",
  "-1:1": "the day before Sports Day",
  "-2:1": "the Saturday before Sports Day",
  "-8:1": "the Sunday eight days before Sports Day",
  "-1:2": "Sports Day and the day before",
  "-2:2": "the Saturday and Sunday before Sports Day",
  "-2:3": "the three-day Sports Day weekend",
};

const offset = (rule: Rule) => `${rule.first_offset}:${rule.length}`;

const RULE_WRITERS: Record<string, Record<Lang, RuleWriter>> = {
  fixed_date: { ja: fixedJa, en: fixedEn },
  nth_weekday: { ja: weekdayJa, en: weekdayEn },
  weekend_of_nth_sunday: {
    ja: (rule) => `${rule.month}月の${nthJa(field(rule, "nth"))}日曜とその前日`,
    en: (rule) => `the ${nthEn(rule)} Sunday of ${monthEn(rule)} and the day before`,
  },
  nearest_sunday: {
    ja: (rule) => spanJa(rule, `${rule.month}月${rule.day}日に近い${WEEKDAY_JA[rule.weekday ?? SUNDAY]}`),
    en: (rule) => spanEn(rule, `the ${WEEKDAY_EN[rule.weekday ?? SUNDAY]} nearest ${monthEn(rule)} ${rule.day}`),
  },
  nearest_weekend: {
    ja: (rule) => `${rule.month}月${rule.day}日に近い日曜とその前日`,
    en: (rule) => `the Sunday nearest ${monthEn(rule)} ${rule.day} and the day before`,
  },
  sports_day: {
    ja: (rule) => OFFSET_JA[offset(rule)] ?? null,
    en: (rule) => OFFSET_EN[offset(rule)] ?? null,
  },
  first_horse_day: {
    ja: (rule) => `${rule.month}月の初午の日`,
    en: (rule) => `the first Day of the Horse in ${monthEn(rule)}`,
  },
  setsubun: { ja: () => "節分の日", en: () => "Setsubun, the day before spring begins" },
};

export function ruleText(rule: Rule, lang: Lang): string | null {
  const days = RULE_WRITERS[rule.kind]?.[lang](rule) ?? null;
  if (!days || rule.every_years <= 1) return days;
  return lang === "ja" ? `${rule.every_years}年に一度、${days}` : `${days}, every ${rule.every_years} years`;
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

const habitJa = (usual: string, rule: Rule | null): string =>
  rule && rule.every_years > 1 ? `${usual}の開催です。` : `例年は${usual}です。`;

function expectedWarning(rule: Rule | null, lang: Lang): string {
  const usual = rule ? ruleText(rule, lang) : null;
  if (lang === "ja") {
    const habit = usual ? habitJa(usual, rule) : "";
    return `主催者の発表はまだありません。${habit}出かける前に公式情報を確認してください。`;
  }
  const habit = usual ? `It is usually held on ${usual}. ` : "";
  return `The organiser has not announced this date yet. ${habit}Check official information before you go.`;
}

const UNCERTAIN: Record<Lang, string> = {
  ja: "この日程は確認できていません。変更や中止の可能性があります。",
  en: "We could not confirm this date. It may change or be cancelled.",
};

const NO_MONTH: Record<Lang, string> = { ja: "開催日はまだ分かりません。", en: "The date is not known yet." };

function monthOnlyWarning(month: number | null, lang: Lang): string {
  if (!month) return NO_MONTH[lang];
  return lang === "ja"
    ? `${month}月に開かれる見込みですが、日にちはまだ分かりません。`
    : `Expected in ${MONTHS_EN[month - 1]}. The day is not known yet.`;
}

export function warningText(event: EventSummary, rule: Rule | null, lang: Lang): string | null {
  if (event.state === "expected") return expectedWarning(rule, lang);
  if (event.state === "uncertain") return UNCERTAIN[lang];
  return event.state === "month_only" ? monthOnlyWarning(event.month, lang) : null;
}

export function whenText(event: Dated, lang: Lang): string {
  if (event.start_date && event.end_date) {
    const text = rangeText(event.start_date, event.end_date, lang);
    if (event.state !== "uncertain") return text;
    return lang === "ja" ? `${text}ごろ` : `around ${text}`;
  }
  if (event.month) return monthText(event.year, event.month, lang);
  return lang === "ja" ? "日程不明" : "Date unknown";
}

export const isNamedAfterPlace = ({ name_ja, place_ja, title_ja }: EventSummary): boolean =>
  !title_ja && name_ja === place_ja;

export function eventName(event: EventSummary, lang: Lang): string {
  if (lang === "ja") return isNamedAfterPlace(event) ? `${event.name_ja}の祭り` : event.name_ja;
  if (event.name_en) return event.name_en;
  const place = event.place_en ?? event.place_ja;
  if (event.title_en) return `${place} ${event.title_en}`;
  return isNamedAfterPlace(event) ? `Festival at ${place}` : event.name_ja;
}

export const streetText = ({ address_ja, town_ja, town_en }: EventSummary, lang: Lang): string =>
  (lang === "ja" ? (address_ja ?? town_ja) : town_en) ?? "";

export function placeText(event: EventSummary, lang: Lang): string {
  const street = streetText(event, lang);
  if (lang === "ja") return `${event.city_ja}${street}`;
  return [street, event.city_en].filter(Boolean).join(", ");
}

export function fullPlaceText(event: EventSummary, lang: Lang): string {
  const place = placeText(event, lang);
  if (lang === "ja") return `${event.prefecture_ja}${place}`;
  const isSameName = event.city_en.split(", ").at(-1) === event.prefecture_en;
  return `${place}${isSameName ? "" : `, ${event.prefecture_en}`}, Japan`;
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
