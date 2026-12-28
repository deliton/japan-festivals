import type { CardEvent } from "@/components/event/types";
import { isNarrow, type ListAddress, PAGE_SIZE, showsUndated, sortOf } from "@/components/list/address";
import type { Filters } from "@/lib/clauses";
import { database } from "@/lib/db";
import { countEvents } from "@/lib/queries";
import { rankOf } from "@/lib/rank";
import { rankEvents } from "@/lib/ranked";
import { rankingDay } from "@/lib/request";
import { areaCounts, perYear } from "./area-counts";

export interface Fold {
  date: string;
  total: number;
}

export type Folds = Readonly<Record<number, Fold>>;

interface Found {
  events: CardEvent[];
  folds: Folds;
  total: number;
  more: boolean;
}

interface Area {
  code: string;
  name_ja: string;
  name_en: string;
}

export interface CoveredPrefecture extends Area {
  cities: Area[];
}

function pointOf(text: string): { lat: number; lon: number } {
  const [lat = 0, lon = 0] = text.split(",").map(Number);
  return { lat, lon };
}

function filtersOf(address: ListAddress, today: string): Filters {
  const { from, to, type, states, q, tier, near, radius, prefecture, city } = address;
  const past = to !== undefined && to < today;
  return {
    from: from ?? (past ? undefined : today),
    to,
    type,
    states: [...states],
    undated: showsUndated(address, today),
    query: q,
    tier: rankOf(tier),
    prefecture,
    city,
    near: near.length > 0 ? { places: near.map(pointOf), radiusKm: radius } : undefined,
  };
}

export const countList = (address: ListAddress, today: string): number =>
  countEvents(database(), filtersOf(address, today));

export function searchList(address: ListAddress, today: string): Found {
  const filters = filtersOf(address, today);
  const { items, total, next, folded } = rankEvents(database(), filters, {
    sort: sortOf(address),
    today: rankingDay(filters, today),
    fold: !isNarrow(address),
    limit: address.page * PAGE_SIZE,
    offset: address.offset,
  });
  return {
    events: items,
    folds: Object.fromEntries(folded.map(({ after, ...fold }) => [after, fold])),
    total,
    more: next !== null,
  };
}

export const coveredAreas = perYear((): CoveredPrefecture[] =>
  areaCounts()
    .prefectures.filter(({ events }) => events > 0)
    .map(({ code, name_ja, name_en, municipalities }) => ({
      code,
      name_ja,
      name_en,
      cities: municipalities
        .filter(({ events }) => events > 0)
        .map((city) => ({ code: city.code, name_ja: city.name_ja, name_en: city.name_en })),
    })),
);
