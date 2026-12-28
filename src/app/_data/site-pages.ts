import { weekendsAt } from "@/components/weekend/days";
import { todayInJapan } from "@/lib/dates";
import { all, database } from "@/lib/db";
import { indexableEvents } from "@/lib/queries";
import { bothLanguages, eventPaths, type Paths } from "@/lib/site";
import { coveredCities, coveredPrefectures, coveredWards } from "./areas";
import { everySpan } from "./days";
import { monthsWithEvents } from "./spans";
import { weekendPaths } from "./weekend";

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
    for (const code of [row.code, row.parent, row.code.slice(0, 2)]) {
      if (code && row.checked > (checked.get(code) ?? "")) checked.set(code, row.checked);
    }
  }
  return [...coveredPrefectures(), ...coveredCities(), ...coveredWards()].map(({ path, code }) => ({
    paths: bothLanguages(path),
    checked: checked.get(code),
  }));
}

function otherPages(): SitePage[] {
  return [
    ...FIXED.map((path) => ({ paths: bothLanguages(path) })),
    ...monthsWithEvents(everySpan(), todayInJapan()).map((month) => ({ paths: bothLanguages(`/calendar/${month}`) })),
    ...areaPages(),
    ...weekendPaths().map((path) => ({
      paths: bothLanguages(path),
      checked: weekendsAt(todayInJapan()).since,
    })),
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
