import type { Areas } from "@/lib/areas";
import type { Prefecture } from "./prefectures";

export type Municipality = Pick<
  Areas["prefectures"][number]["municipalities"][number],
  "code" | "parent" | "name_ja" | "name_en" | "states" | "lat" | "lon"
>;

export interface Area {
  code: string;
  name_ja: string;
  name_en: string;
  path: string;
  events: number;
  point: { lat: number; lon: number } | null;
  wards: Area[];
}

const ENDING = /[-\s](?:ku|shi|cho|machi|mura|son)$/;

export const prefecturePath = ({ name_en }: Pick<Prefecture, "name_en">): string => `/areas/${name_en.toLowerCase()}`;

export function slugOf(name: string): string {
  const plain = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  return plain
    .replace(ENDING, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const total = ({ states }: Municipality) => Object.values(states).reduce((sum, count) => sum + count, 0);

function areaOf(row: Municipality, wards: Area[] = []): Area {
  const { code, name_ja, name_en, lat, lon, parent } = row;
  return {
    code,
    name_ja: parent ? name_ja.replace(/^.+?市(?=.+区$)/, "") : name_ja,
    name_en: parent ? (name_en.split(", ")[0] ?? name_en) : name_en,
    path: "",
    events: total(row),
    point: lat === null || lon === null ? null : { lat, lon },
    wards,
  };
}

function withPaths(areas: readonly Area[], base: string): Area[] {
  const used = new Set<string>();
  return areas.map((area) => {
    const slug = slugOf(area.name_en);
    const own = slug && !used.has(slug) ? slug : [slug, area.code].filter(Boolean).join("-");
    used.add(own);
    const path = `${base}/${own}`;
    return { ...area, path, wards: withPaths(area.wards, path) };
  });
}

export function buildAreas(prefecture: Pick<Prefecture, "name_en">, rows: readonly Municipality[]): Area[] {
  const wards = Map.groupBy(rows, (row) => row.parent);
  const cities = (wards.get(null) ?? []).map((city) =>
    areaOf(
      city,
      (wards.get(city.code) ?? []).map((ward) => areaOf(ward)),
    ),
  );
  return withPaths(cities, prefecturePath(prefecture)).map((city) =>
    city.name_en === prefecture.name_en ? { ...city, name_en: `${city.name_en} City` } : city,
  );
}
