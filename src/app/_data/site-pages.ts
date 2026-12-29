import { PERIODS, turnsAt } from "@/components/soon/days";
import { todayInJapan } from "@/lib/dates";
import { all, database } from "@/lib/db";
import { indexableEvents } from "@/lib/queries";
import { bothLanguages, eventPaths, type Paths } from "@/lib/site";
import { areasAround } from "./area-filters";
import { coveredCities, coveredPrefectures, coveredWards, regions } from "./areas";
import { everySpan } from "./days";
import { soonPaths } from "./soon";
import { monthsWithEvents } from "./spans";

export interface SitePage {
  paths: Paths;
  checked?: string | undefined;
}

const MOST_IN_A_PART = 10_000;
const FIXED = ["", "/list", "/map", "/areas", "/about", "/sources", "/app"];

function areaPages(): SitePage[] {
  const rows = all<{ code: string; parent: string | null; checked: string }>(
    database(),
    `SELECT municipality_code AS code, parent_code AS parent, max(checked_on) AS checked
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id
     JOIN municipality ON code = municipality_code GROUP BY 1`,
  );
  const checked = new Map<string, string>();
  for (const row of rows) {
    for (const code of [row.code, row.parent, ...areasAround(row.code)]) {
      if (code && row.checked > (checked.get(code) ?? "")) checked.set(code, row.checked);
    }
  }
  return [...regions(), ...coveredPrefectures(), ...coveredCities(), ...coveredWards()].map(({ path, code }) => ({
    paths: bothLanguages(path),
    checked: checked.get(code),
  }));
}

function soonPages(today: string): SitePage[] {
  return PERIODS.flatMap((period) =>
    soonPaths(period, today).map((path) => ({
      paths: bothLanguages(path),
      checked: turnsAt(period, today).since,
    })),
  );
}

function otherPages(): SitePage[] {
  const today = todayInJapan();
  return [
    ...FIXED.map((path) => ({ paths: bothLanguages(path) })),
    ...monthsWithEvents(everySpan()).map((month) => ({ paths: bothLanguages(`/calendar/${month}`) })),
    ...areaPages(),
    ...soonPages(today),
  ];
}

const eventPages = (): SitePage[] =>
  indexableEvents(database()).map((event) => ({ paths: eventPaths(event), checked: event.checked_on }));

function inParts(pages: SitePage[]): SitePage[][] {
  return Array.from({ length: Math.ceil(pages.length / MOST_IN_A_PART) }, (_, index) =>
    pages.slice(index * MOST_IN_A_PART, (index + 1) * MOST_IN_A_PART),
  );
}

export const siteParts = (): SitePage[][] => [eventPages(), otherPages()].flatMap(inParts);

export const sitePages = (): SitePage[] => siteParts().flat();
