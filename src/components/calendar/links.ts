import type { Lang } from "@/lib/dates";

export type Query = readonly (readonly [name: string, value: string])[];

const withQuery = (path: string, query: Query) =>
  query.length > 0 ? `${path}?${query.map(([name, value]) => `${name}=${value}`).join("&")}` : path;

export function calendarHref(lang: Lang, month: string | null, query: Query, day?: string): string {
  return withQuery(`/${lang}/calendar${month ? `/${month}` : ""}`, day ? [...query, ["day", day]] : query);
}

export function listHref(lang: Lang, query: Query, dates: Query): string {
  return withQuery(`/${lang}/list`, [...dates, ...query]);
}
