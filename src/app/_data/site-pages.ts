import { all, database } from "@/lib/db";
import { indexableEvents } from "@/lib/queries";
import { prefectureSlug } from "./area-tree";
import { coveredAreas, prefectureCounts } from "./areas";

interface SitePage {
  path: string;
  checked?: string | undefined;
}

const FIXED = ["", "/list", "/map", "/areas", "/about", "/sources", "/app"];

const nextMonth = (month: string): string =>
  new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString().slice(0, 7);

function monthsWithEvents(): string[] {
  const spans = all<{ first_month: string; last_month: string }>(
    database(),
    `SELECT DISTINCT coalesce(substr(start_date, 1, 7), printf('%04d-%02d', year, month)) AS first_month,
       coalesce(substr(end_date, 1, 7), printf('%04d-%02d', year, month)) AS last_month
     FROM occurrence WHERE start_date IS NOT NULL OR month IS NOT NULL`,
  );
  const months = new Set<string>();
  for (const { first_month, last_month } of spans) {
    for (let month = first_month; month <= last_month; month = nextMonth(month)) months.add(month);
  }
  return [...months].toSorted();
}

function areaPages(): SitePage[] {
  const rows = all<{ code: string; checked: string }>(
    database(),
    `SELECT municipality_code AS code, max(checked_on) AS checked
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id GROUP BY 1`,
  );
  const latest = (matches: (code: string) => boolean) =>
    rows.reduce<string | undefined>(
      (max, row) => (matches(row.code) && (!max || row.checked > max) ? row.checked : max),
      undefined,
    );
  const prefectures = prefectureCounts().filter(({ events }) => events > 0);
  const areas = coveredAreas().flatMap((city) => [city, ...city.wards.filter(({ events }) => events > 0)]);
  return [
    ...prefectures.map((item) => ({
      path: `/areas/${prefectureSlug(item)}`,
      checked: latest((code) => code.startsWith(item.code)),
    })),
    ...areas.map(({ path, codes }) => ({ path, checked: latest((code) => codes.includes(code)) })),
  ];
}

export function sitePages(): SitePage[] {
  return [
    ...FIXED.map((path) => ({ path })),
    ...monthsWithEvents().map((month) => ({ path: `/calendar/${month}` })),
    ...areaPages(),
    ...indexableEvents(database()).map((event) => ({ path: `/events/${event.id}`, checked: event.checked_on })),
  ];
}
