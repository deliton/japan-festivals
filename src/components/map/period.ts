import { thisWeekend } from "@/components/event/when";
import type { Lang } from "@/lib/dates";
import { RANK_NAMES, TYPES, type EventType, type RankName } from "@/lib/types";

export const PERIODS = ["weekend", "month", "all"] as const;
export type Period = (typeof PERIODS)[number];

export const TRIALS = ["down", "slow", "nowebgl", "noscript"] as const;
export type Trial = (typeof TRIALS)[number];

export interface MapQuery {
  period: Period;
  type?: EventType | undefined;
  tier?: RankName | undefined;
  area?: string | undefined;
}

const AREA = /^(\d{2}|\d{5})$/;

export function oneOf<Value extends string>(allowed: readonly Value[], text: unknown): Value | undefined {
  return allowed.find((value) => value === text);
}

export function readQuery(values: Record<string, unknown>): Partial<MapQuery> {
  const period = oneOf(PERIODS, values.period);
  const area = [values.city, values.prefecture].find(
    (code): code is string => typeof code === "string" && AREA.test(code),
  );
  return {
    ...(period && { period }),
    type: oneOf(TYPES, values.type),
    tier: oneOf(RANK_NAMES, values.tier),
    ...(area && { area }),
  };
}

function searchWith(period: Record<string, string | undefined>, { type, tier, area }: Partial<MapQuery>): string {
  const values = { ...period, type, tier, [area?.length === 2 ? "prefecture" : "city"]: area };
  const given = Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1]));
  return given.length > 0 ? `?${new URLSearchParams(given).toString()}` : "";
}

export const searchOf = (query: Partial<MapQuery>): string => searchWith({ period: query.period }, query);

export const listAddress = (lang: Lang, query: MapQuery): string =>
  `/${lang}/list${searchWith({ when: query.period === "all" ? undefined : query.period }, query)}`;

function monthEnd(today: string): string {
  return new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0)).toISOString().slice(0, 10);
}

export function rangeOf(period: Period, today: string): { from: string; to?: string } {
  if (period === "weekend") return thisWeekend(today);
  return period === "month" ? { from: today, to: monthEnd(today) } : { from: today };
}
