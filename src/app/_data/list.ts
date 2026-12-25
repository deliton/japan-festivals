import type { CardEvent } from "@/components/event/types";
import { isNarrow, type ListAddress, PAGE_SIZE, sortOf } from "@/components/list/address";
import { folded, type Folds, placed, sorted } from "@/components/list/arrange";
import { all, database } from "@/lib/db";
import { listEvents } from "@/lib/queries";
import { withImages } from "./cards";

const EVERYTHING = 10_000;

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

function cityTest(city: string): (code: string) => boolean {
  if (!/^\d{2}1[0345]0$/.test(city)) return (code) => code === city;
  const wards = city.endsWith("100") ? 29 : 10;
  return (code) =>
    code.slice(0, 2) === city.slice(0, 2) && Number(code) >= Number(city) && Number(code) <= Number(city) + wards;
}

function areaTest({ prefecture, city }: ListAddress): (event: CardEvent) => boolean {
  const inCity = city ? cityTest(city) : null;
  return ({ city_code: code }) => (!prefecture || code.startsWith(prefecture)) && (!inCity || inCity(code));
}

function matching(address: ListAddress, today: string): CardEvent[] {
  const { from, to, type, states, undated, q, scales, platinum, near, radius } = address;
  const past = to !== undefined && to < today;
  const filters = { from: from ?? (past ? undefined : today), to, type, states: [...states], undated, query: q };
  const inArea = areaTest(address);
  return listEvents(database(), filters, EVERYTHING)
    .items.map((event) => placed(event, near))
    .filter(
      (event) =>
        inArea(event) &&
        (scales.length === 0 || scales.includes(event.scale)) &&
        (!platinum || event.is_platinum === 1) &&
        (!radius || (event.distance_km !== undefined && event.distance_km <= radius)),
    );
}

export const countList = (address: ListAddress, today: string): number => matching(address, today).length;

export function searchList(address: ListAddress, today: string): Found {
  const every = sorted(matching(address, today), sortOf(address), address.near, today);
  const { kept, folds } = isNarrow(address) ? { kept: every, folds: {} } : folded(every);
  const end = address.offset + address.page * PAGE_SIZE;
  return { events: withImages(kept.slice(address.offset, end)), folds, total: every.length, more: kept.length > end };
}

function cityOfWard({ code, name_ja, name_en }: Area): Area | null {
  const [, city] = /^(.+市).+区$/.exec(name_ja) ?? [];
  const start = [150, 140, 130, 100].find((number) => Number(code.slice(2)) > number);
  if (!city || !start) return null;
  return { code: `${code.slice(0, 2)}${start}`, name_ja: city, name_en: name_en.split(", ").at(-1) ?? name_en };
}

export function coveredAreas(): CoveredPrefecture[] {
  const cities = all<Area & { prefecture_ja: string; prefecture_en: string }>(
    database(),
    `SELECT code, name_ja, name_en, prefecture_ja, prefecture_en FROM municipality
     WHERE code IN (SELECT municipality_code FROM place JOIN event ON place_id = place.id) ORDER BY code`,
  );
  const prefectures = new Map<string, CoveredPrefecture>();
  for (const { code, name_ja, name_en, prefecture_ja, prefecture_en } of cities) {
    const key = code.slice(0, 2);
    const prefecture = prefectures.get(key) ?? {
      code: key,
      name_ja: prefecture_ja,
      name_en: prefecture_en,
      cities: [],
    };
    const whole = cityOfWard({ code, name_ja, name_en });
    if (whole && !prefecture.cities.some((city) => city.code === whole.code)) prefecture.cities.push(whole);
    prefecture.cities.push({ code, name_ja, name_en });
    prefectures.set(key, prefecture);
  }
  return [...prefectures.values()];
}
