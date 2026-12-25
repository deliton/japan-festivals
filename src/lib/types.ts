export type State = "confirmed" | "expected" | "uncertain" | "month_only" | "cancelled";
export type EventType = "matsuri" | "fireworks";
export type Scale = "neighbourhood" | "regional" | "national";
type Precision = "point" | "venue" | "nearby" | "town" | "town_group" | "unknown";

export const STATES: readonly State[] = ["confirmed", "expected", "uncertain", "month_only", "cancelled"];
export const TYPES: readonly EventType[] = ["matsuri", "fireworks"];

export interface EventSummary {
  id: number;
  name_ja: string;
  name_en: string | null;
  title_ja: string | null;
  title_en: string | null;
  highlight_ja: string | null;
  type: EventType;
  has_fireworks: number;
  category: string;
  scale: Scale;
  motif: string;
  is_platinum: number;
  place_id: number;
  place_ja: string;
  place_kind: string;
  place_reading: string | null;
  place_en: string | null;
  address_ja: string | null;
  town_en: string | null;
  city_code: string;
  city_ja: string;
  city_en: string;
  prefecture_ja: string;
  prefecture_en: string;
  lat: number | null;
  lon: number | null;
  position_precision: Precision;
  occurrence_id: number;
  year: number;
  start_date: string | null;
  end_date: string | null;
  month: number | null;
  state: State;
  basis: string;
  stability: string;
}

export interface Rule {
  kind: string;
  month: number | null;
  day: number | null;
  nth: number | null;
  weekday: number | null;
  first_offset: number | null;
  length: number;
  every_years: number;
  basis: string;
  stability: string;
}

export interface Occurrence {
  year: number;
  start_date: string | null;
  end_date: string | null;
  month: number | null;
  state: State;
  alternative_start: string | null;
  alternative_end: string | null;
  checked_on: string;
}

export type ImageKind = "event" | "organiser" | "visitor" | "place" | "illustration";

export interface EventImage {
  id: number;
  kind: ImageKind;
  url: string;
  width: number;
  height: number;
  taken_year: number | null;
  is_cropped: number;
  caption_ja: string | null;
  caption_en: string | null;
  author: string;
  source_name: string;
  page_url: string | null;
  licence: string;
  licence_url: string | null;
  credit_line: string | null;
}

export interface EventDetail {
  event: EventSummary;
  occurrences: Occurrence[];
  rule: Rule | null;
  past: { year: number; main_day: string | null; state: "held" | "cancelled" | "not_held" }[];
  sources: {
    url: string;
    name_ja: string;
    name_en: string;
    terms: string;
    attribution: string | null;
    checked_on: string;
  }[];
  texts: {
    lang: "ja" | "en";
    about: string | null;
    history: string | null;
    history_subject: string | null;
    licence: string;
  }[];
  images: EventImage[];
  platinum: { criterion: string; statement_ja: string; statement_en: string; source_url: string; checked_on: string }[];
}
