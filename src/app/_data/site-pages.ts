import { todayInJapan } from "@/lib/dates";
import { all, database } from "@/lib/db";
import { indexableEvents } from "@/lib/queries";
import { coveredCities, coveredPrefectures, coveredWards } from "./areas";
import { everySpan } from "./days";
import { monthsWithEvents } from "./spans";

interface SitePage {
  path: string;
  checked?: string | undefined;
}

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
    path,
    checked: checked.get(code),
  }));
}

export function sitePages(): SitePage[] {
  return [
    ...FIXED.map((path) => ({ path })),
    ...monthsWithEvents(everySpan(), todayInJapan()).map((month) => ({ path: `/calendar/${month}` })),
    ...areaPages(),
    ...indexableEvents(database()).map((event) => ({ path: `/events/${event.id}`, checked: event.checked_on })),
  ];
}
