export type State = "confirmed" | "expected" | "uncertain" | "month_only" | "cancelled";
export type EventType = "matsuri" | "fireworks";
export type Scale = "neighbourhood" | "regional" | "national";
export type Tier = 0 | 1 | 2 | 3;
export type Rank = Exclude<Tier, 0>;
export type RankName = "bronze" | "silver" | "gold";
type Precision = "point" | "venue" | "nearby" | "town" | "town_group" | "unknown";

export const STATES: readonly State[] = ["confirmed", "expected", "uncertain", "month_only", "cancelled"];
export const TYPES: readonly EventType[] = ["matsuri", "fireworks"];
export const RANK_NAMES: readonly RankName[] = ["bronze", "silver", "gold"];
export const GOLD: Rank = 3;
export const SCALES: readonly Scale[] = ["neighbourhood", "regional", "national"];

export interface EventSummary {
  id: number;
  name_ja: string;
  reading: string | null;
  name_en: string | null;
  title_ja: string | null;
  title_en: string | null;
  highlight_ja: string | null;
  type: EventType;
  has_fireworks: number;
  category: string;
  scale: Scale;
  motif: string;
  tier: Tier;
  official_url: string | null;
  slug_ja: string;
  slug_en: string;
  place_id: number;
  place_ja: string;
  place_kind: string;
  place_reading: string | null;
  place_en: string | null;
  address_ja: string | null;
  town_ja: string | null;
  town_en: string | null;
  prefecture_code: string;
  city_code: string;
  city_parent: string | null;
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
  image_id: number | null;
  image_url: string | null;
  image_kind: ImageKind | null;
  image_width: number | null;
  image_height: number | null;
  image_focus_x: number | null;
  image_focus_y: number | null;
  image_credit: string | null;
}

export type Dated = Pick<EventSummary, "start_date" | "end_date" | "month" | "year" | "state">;

export type NearSummary = EventSummary & { distance_km: number | null; near_index: number | null };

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
  taken_on: string | null;
  is_cropped: number;
  changes: string | null;
  focus_x: number | null;
  focus_y: number | null;
  caption_ja: string | null;
  caption_en: string | null;
  author: string;
  source_name: string;
  page_url: string | null;
  licence: string;
  licence_url: string | null;
  credit_line: string | null;
}

export interface TextOrigin {
  lang: "ja" | "en";
  history_subject: "festival" | "place" | null;
  origin: "own" | "adapted" | "copied";
  source_name: string | null;
  source_url: string | null;
  source_revision: string | null;
  licence: string;
  licence_url: string | null;
}

export type EventText = TextOrigin & { about: string | null; history: string | null; sources?: TextSource[] };

export interface TextSource {
  name: string;
  title: string | null;
  url: string;
  revision: string | null;
}

export type SourcedText = Omit<TextOrigin, "history_subject" | "licence_url"> &
  Pick<EventText, "about" | "history"> & { sources: TextSource[] };

export interface FestivalKind {
  id: string;
  name_ja: string;
  name_en: string;
  texts: SourcedText[];
}

export type Criterion = "heritage" | "list" | "article" | "visitors" | "television";

export interface TierReason {
  criterion: Criterion;
  counts: number;
  statement_ja: string;
  statement_en: string;
  source_ja: string;
  source_en: string;
  source_url: string;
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
  texts: EventText[];
  place_texts: SourcedText[];
  kind: FestivalKind | null;
  facts: { key: string; value_ja: string; value_en: string | null; source_ja: string; source_en: string }[];
  images: EventImage[];
  tier_reasons: TierReason[];
}
