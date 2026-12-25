import type { DatabaseSync } from "node:sqlite";
import prefectures from "../../data/prefectures.json";
import { all } from "./db";
import { STATES, type State } from "./types";

export interface Counts {
  events: number;
  platinum: number;
  states: Record<State, number>;
  months: number[];
}

export interface City extends Counts {
  code: string;
  parent: string | null;
  name_ja: string;
  name_en: string;
  surveyed_on: string | null;
  lat: number | null;
  lon: number | null;
}

export interface Prefecture extends Counts {
  code: string;
  name_ja: string;
  name_en: string;
  region: string;
  municipalities: City[];
}

export interface Areas {
  year: number;
  updated_on: string;
  prefectures: Prefecture[];
}

type CityRow = Omit<City, keyof Counts>;

const nothing = (): Counts => ({
  events: 0, platinum: 0, states: Object.fromEntries(STATES.map((state) => [state, 0])) as Record<State, number>, months: Array(12).fill(0),
});

function middle(parts: Pick<City, "lat" | "lon">[]): Pick<City, "lat" | "lon"> {
  const placed = parts.filter(({ lat }) => lat !== null);
  const mean = (side: "lat" | "lon") => (placed.length > 0 ? placed.reduce((sum, part) => sum + part[side]!, 0) / placed.length : null);
  return { lat: mean("lat"), lon: mean("lon") };
}

export function calendarYear(today: string): number {
  return Number(today.slice(0, 4)) + Number(Number(today.slice(5, 7)) >= 10);
}

export function areas(db: DatabaseSync, year: number): Areas {
  const cities = all<CityRow>(
    db,
    `SELECT code, parent_code AS parent, municipality.name_ja, municipality.name_en, surveyed_on, avg(lat) AS lat, avg(lon) AS lon
     FROM municipality LEFT JOIN place ON municipality_code = code GROUP BY code ORDER BY code`,
  ).map((city) => ({ ...city, ...nothing() }));
  const found: Prefecture[] = prefectures.map((prefecture) => ({ ...prefecture, ...nothing(), municipalities: [] }));
  const cityOf = new Map(cities.map((city) => [city.code, city]));
  const prefectureOf = new Map(found.map((prefecture) => [prefecture.code, prefecture]));
  const holders = (code: string): Counts[] => {
    const city = cityOf.get(code)!;
    const parent = city.parent ? cityOf.get(city.parent) : undefined;
    return [city, ...(parent ? [parent] : []), prefectureOf.get(code.slice(0, 2))!];
  };
  const events = all<{ code: string; is_platinum: number }>(
    db, "SELECT municipality_code AS code, is_platinum FROM event JOIN place ON place.id = place_id",
  );
  for (const { code, is_platinum } of events) {
    for (const holder of holders(code)) {
      holder.events += 1;
      holder.platinum += is_platinum;
    }
  }
  const occurrences = all<{ code: string; state: State; month: number | null }>(
    db,
    `SELECT municipality_code AS code, state, coalesce(CAST(substr(start_date, 6, 2) AS INTEGER), month) AS month
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id WHERE year = ?`,
    [year],
  );
  for (const { code, state, month } of occurrences) {
    for (const holder of holders(code)) {
      holder.states[state] += 1;
      if (month) holder.months[month - 1]! += 1;
    }
  }
  for (const city of cities.filter(({ lat }) => lat === null)) Object.assign(city, middle(cities.filter(({ parent }) => parent === city.code)));
  for (const city of cities) prefectureOf.get(city.code.slice(0, 2))!.municipalities.push(city);
  const [meta] = all<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'updated_on'");
  return { year, updated_on: meta?.value ?? "", prefectures: found };
}
