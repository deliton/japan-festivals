import { cache } from "react";
import { todayInJapan } from "@/lib/dates";
import { all, database } from "@/lib/db";
import { distanceKm } from "@/lib/ranking";
import { dataYear } from "./area-events";
import { type Area, buildAreas, type Municipality, prefectureSlug } from "./area-tree";
import { type Prefecture, PREFECTURES } from "./prefectures";

const NEARBY_KM = 60;
const NEARBY_LIMIT = 8;

interface PrefectureCount extends Prefecture {
  events: number;
}

const municipalities = cache((): Municipality[] =>
  all<Municipality>(
    database(),
    `SELECT code, municipality.name_ja, municipality.name_en, count(event_id) AS events, count(lat) AS located,
       avg(lat) AS lat, avg(lon) AS lon
     FROM municipality LEFT JOIN (
       SELECT event_id, municipality_code, lat, lon FROM occurrence
       JOIN event ON event.id = event_id JOIN place ON place.id = place_id WHERE year = ?
     ) ON municipality_code = code
     GROUP BY code ORDER BY code`,
    [dataYear(todayInJapan())],
  ),
);

export function prefectureCounts(): PrefectureCount[] {
  const counts = new Map<string, number>();
  for (const { code, events } of municipalities()) {
    const prefecture = code.slice(0, 2);
    counts.set(prefecture, (counts.get(prefecture) ?? 0) + events);
  }
  return PREFECTURES.map((prefecture) => ({ ...prefecture, events: counts.get(prefecture.code) ?? 0 }));
}

export function busiestPrefectures(limit: number): PrefectureCount[] {
  return prefectureCounts()
    .filter(({ events }) => events > 0)
    .toSorted((a, b) => b.events - a.events || a.code.localeCompare(b.code))
    .slice(0, limit);
}

export function areasOf(prefecture: Prefecture): Area[] {
  return buildAreas(prefecture, municipalities());
}

export const byEvents = (areas: readonly Area[]): Area[] =>
  areas.toSorted((a, b) => b.events - a.events || a.code.localeCompare(b.code));

export function findPrefecture(slug: string): Prefecture | undefined {
  return PREFECTURES.find((prefecture) => prefectureSlug(prefecture) === slug);
}

export interface FoundArea {
  prefecture: Prefecture;
  city: Area;
  ward?: Area | undefined;
}

export function findArea(slugs: { prefecture: string; city: string; ward?: string }): FoundArea | null {
  const prefecture = findPrefecture(slugs.prefecture);
  if (!prefecture) return null;
  const path = `/areas/${slugs.prefecture}/${slugs.city}`;
  const city = areasOf(prefecture).find((area) => area.path === path);
  if (!city) return null;
  if (slugs.ward === undefined) return { prefecture, city };
  const ward = city.wards.find((area) => area.path === `${path}/${slugs.ward}`);
  return ward ? { prefecture, city, ward } : null;
}

export const everyArea = cache((): Area[] => PREFECTURES.flatMap((prefecture) => areasOf(prefecture)));

export const coveredAreas = (): Area[] => everyArea().filter(({ events }) => events > 0);

export function nearbyAreas({ city, ward }: FoundArea): Area[] {
  const from = (ward ?? city).point;
  if (!from) return [];
  const others = coveredAreas().filter(({ code }) => code !== city.code);
  const siblings = ward ? city.wards.filter(({ code, events }) => code !== ward.code && events > 0) : [];
  return [...siblings, ...others]
    .flatMap((area) =>
      area.point ? [{ area, km: distanceKm(from.lat, from.lon, area.point.lat, area.point.lon) }] : [],
    )
    .filter(({ km }) => km <= NEARBY_KM)
    .toSorted((a, b) => a.km - b.km)
    .slice(0, NEARBY_LIMIT)
    .map(({ area }) => area);
}
