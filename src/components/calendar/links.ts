import type { Lang } from "@/lib/dates";
import type { RankName } from "@/lib/types";

export const NEAR_KM = 25;

export type Query = readonly (readonly [name: string, value: string])[];

export const tierQuery = (tier: RankName | undefined): Query => (tier ? [["tier", tier]] : []);

const withQuery = (path: string, query: Query) =>
  query.length > 0 ? `${path}?${query.map(([name, value]) => `${name}=${value}`).join("&")}` : path;

export function calendarHref(lang: Lang, month: string | null, query: Query, day?: string): string {
  return withQuery(`/${lang}/calendar${month ? `/${month}` : ""}`, day ? [...query, ["day", day]] : query);
}

export function listHref(lang: Lang, query: Query, dates: Query): string {
  const names = query.map(([name]) => name);
  const radius: Query = names.includes("near") && !names.includes("radius_km") ? [["radius_km", String(NEAR_KM)]] : [];
  return withQuery(`/${lang}/list`, [...dates, ...query, ...radius]);
}
