import { distanceKm } from "@/lib/geo";
import type { EventSummary } from "@/lib/types";
import { areaCounts, perYear } from "./area-counts";
import { type Area, buildAreas, prefecturePath } from "./area-tree";
import { type Prefecture, type Region, REGIONS } from "./prefectures";

const NEARBY_KM = 60;
const NEARBY_LIMIT = 8;

export interface PrefectureAreas extends Prefecture {
  path: string;
  events: number;
  cities: Area[];
}

export const prefectures = perYear((): PrefectureAreas[] =>
  areaCounts().prefectures.map((prefecture) => {
    const { code, name_ja, name_en, states, municipalities } = prefecture;
    const events = Object.values(states).reduce((sum, count) => sum + count, 0);
    const cities = buildAreas(prefecture, municipalities);
    return { code, name_ja, name_en, path: prefecturePath(prefecture), events, cities };
  }),
);

export function byEvents<Counted extends { events: number; code: string }>(counted: readonly Counted[]): Counted[] {
  return counted.toSorted((a, b) => b.events - a.events || a.code.localeCompare(b.code));
}

export const coveredPrefectures = (): PrefectureAreas[] => byEvents(prefectures().filter(({ events }) => events > 0));

export interface RegionAreas extends Region {
  events: number;
  prefectures: PrefectureAreas[];
}

export const regions = perYear((): RegionAreas[] =>
  REGIONS.filter((region) => region.prefectures.length > 1)
    .map((region) => {
      const codes = new Set(region.prefectures.map(({ code }) => code));
      const covered = coveredPrefectures().filter(({ code }) => codes.has(code));
      return { ...region, prefectures: covered, events: covered.reduce((sum, { events }) => sum + events, 0) };
    })
    .filter(({ events }) => events > 0),
);

export const findRegion = (slug: string): RegionAreas | undefined => regions().find(({ code }) => code === slug);

export const regionOf = (prefecture: string): RegionAreas | undefined =>
  regions().find(({ prefectures: inside }) => inside.some(({ code }) => code === prefecture));

const everyCity = (): Area[] => prefectures().flatMap(({ cities }) => cities);

export const coveredCities = (): Area[] => everyCity().filter(({ events }) => events > 0);

export const coveredWards = (): Area[] =>
  coveredCities().flatMap(({ wards }) => wards.filter(({ events }) => events > 0));

export const findPrefecture = (slug: string): PrefectureAreas | undefined =>
  prefectures().find(({ path }) => path === `/areas/${slug}`);

export interface FoundArea {
  prefecture: PrefectureAreas;
  city: Area;
  ward?: Area | undefined;
}

export function findArea(slugs: { prefecture: string; city: string; ward?: string }): FoundArea | null {
  const prefecture = findPrefecture(slugs.prefecture);
  const city = prefecture?.cities.find((area) => area.path === `${prefecture.path}/${slugs.city}`);
  if (!prefecture || !city) return null;
  if (slugs.ward === undefined) return { prefecture, city };
  const ward = city.wards.find((area) => area.path === `${city.path}/${slugs.ward}`);
  return ward ? { prefecture, city, ward } : null;
}

type Placed = Pick<EventSummary, "prefecture_code" | "city_code" | "city_parent">;
type Step = Pick<Area, "name_ja" | "name_en" | "path">;

export function areaSteps({ prefecture_code, city_code, city_parent }: Placed): Step[] {
  const prefecture = prefectures().find(({ code }) => code === prefecture_code);
  const city = prefecture?.cities.find(({ code }) => code === (city_parent ?? city_code));
  const ward = city?.wards.find(({ code }) => code === city_code);
  return [prefecture, city, ward].filter((step) => step !== undefined);
}

export function nearbyAreas({ city, ward }: FoundArea): Area[] {
  const from = (ward ?? city).point;
  if (!from) return [];
  const others = coveredCities().filter(({ code }) => code !== city.code);
  const siblings = ward ? city.wards.filter(({ code, events }) => code !== ward.code && events > 0) : [];
  return [...siblings, ...others]
    .flatMap((area) => (area.point ? [{ area, km: distanceKm(from, area.point) }] : []))
    .filter(({ km }) => km <= NEARBY_KM)
    .toSorted((a, b) => a.km - b.km)
    .slice(0, NEARBY_LIMIT)
    .map(({ area }) => area);
}
