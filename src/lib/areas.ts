import type { DatabaseSync } from "node:sqlite";
import prefectures from "../../data/prefectures.json";
import { all } from "./db";
import { must } from "./must";
import { metaValue } from "./queries";
import { STATES, type State } from "./types";

interface Counts {
  events: number;
  platinum: number;
  states: Record<State, number>;
  months: number[];
}

interface City extends Counts {
  code: string;
  parent: string | null;
  name_ja: string;
  name_en: string;
  surveyed_on: string | null;
  lat: number | null;
  lon: number | null;
}

interface Prefecture extends Counts {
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
  events: 0,
  platinum: 0,
  states: Object.fromEntries(STATES.map((state) => [state, 0])) as Record<State, number>,
  months: Array(12).fill(0),
});

function mean(values: (number | null)[]): number | null {
  const known = values.filter((value) => value !== null);
  return known.length > 0 ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
}

export function calendarYear(today: string): number {
  return Number(today.slice(0, 4)) + Number(Number(today.slice(5, 7)) >= 10);
}

type Holders = (code: string) => Counts[];

function countHeld(db: DatabaseSync, holders: Holders): void {
  const events = all<{ code: string; is_platinum: number }>(
    db,
    "SELECT municipality_code AS code, is_platinum FROM event JOIN place ON place.id = place_id",
  );
  for (const { code, is_platinum } of events) {
    for (const holder of holders(code)) {
      holder.events += 1;
      holder.platinum += is_platinum;
    }
  }
}

function countYear(db: DatabaseSync, year: number, holders: Holders): void {
  const occurrences = all<{ code: string; state: State; month: number | null }>(
    db,
    `SELECT municipality_code AS code, state, coalesce(CAST(substr(start_date, 6, 2) AS INTEGER), month) AS month
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id WHERE year = ?`,
    [year],
  );
  for (const { code, state, month } of occurrences) {
    for (const holder of holders(code)) {
      holder.states[state] += 1;
      if (month) holder.months[month - 1] = (holder.months[month - 1] ?? 0) + 1;
    }
  }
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
  const holders: Holders = (code) => {
    const city = must(cityOf.get(code));
    const parent = city.parent ? [must(cityOf.get(city.parent))] : [];
    return [city, ...parent, must(prefectureOf.get(code.slice(0, 2)))];
  };
  countHeld(db, holders);
  countYear(db, year, holders);
  for (const city of cities) {
    const wards = cities.filter(({ parent }) => parent === city.code);
    city.lat ??= mean(wards.map(({ lat }) => lat));
    city.lon ??= mean(wards.map(({ lon }) => lon));
    must(prefectureOf.get(city.code.slice(0, 2))).municipalities.push(city);
  }
  return { year, updated_on: metaValue(db, "updated_on") ?? "", prefectures: found };
}
