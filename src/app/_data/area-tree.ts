import type { Prefecture } from "./prefectures";

export interface Municipality {
  code: string;
  name_ja: string;
  name_en: string;
  events: number;
  located: number;
  lat: number | null;
  lon: number | null;
}

export interface Area {
  code: string;
  codes: string[];
  name_ja: string;
  name_en: string;
  path: string;
  events: number;
  point: { lat: number; lon: number } | null;
  wards: Area[];
}

const CITIES_WITH_WARDS = [
  "01100",
  "04100",
  "11100",
  "12100",
  "14100",
  "14130",
  "14150",
  "15100",
  "22100",
  "22130",
  "23100",
  "26100",
  "27100",
  "27140",
  "28100",
  "33100",
  "34100",
  "40100",
  "40130",
  "43100",
];
const ENDING = /[-\s](?:ku|shi|cho|machi|mura|son)$/;

export const prefectureSlug = ({ name_en }: Pick<Prefecture, "name_en">): string => name_en.toLowerCase();

export function parentCode(code: string): string | null {
  if (code[2] !== "1" || CITIES_WITH_WARDS.includes(code)) return null;
  const parents = CITIES_WITH_WARDS.filter((city) => city.slice(0, 2) === code.slice(0, 2) && city < code);
  return parents.at(-1) ?? null;
}

export function slugOf(name: string): string {
  const plain = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  return plain
    .replace(ENDING, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function cityName(row: Municipality): Pick<Municipality, "name_ja" | "name_en"> {
  return {
    name_ja: row.name_ja.replace(/^(.+?市).+区$/, "$1"),
    name_en: row.name_en.split(", ").at(-1) ?? row.name_en,
  };
}

function wardName(row: Municipality): Pick<Municipality, "name_ja" | "name_en"> {
  return { name_ja: row.name_ja.replace(/^.+?市(?=.+区$)/, ""), name_en: row.name_en.split(", ")[0] ?? row.name_en };
}

function pointOf(rows: readonly Municipality[]): Area["point"] {
  const located = rows.reduce((sum, row) => sum + row.located, 0);
  if (located === 0) return null;
  const mean = (key: "lat" | "lon") => rows.reduce((sum, row) => sum + (row[key] ?? 0) * row.located, 0) / located;
  return { lat: mean("lat"), lon: mean("lon") };
}

function areaOf(code: string, names: Pick<Municipality, "name_ja" | "name_en">, rows: readonly Municipality[]): Area {
  const events = rows.reduce((sum, row) => sum + row.events, 0);
  return { code, codes: rows.map((row) => row.code), ...names, path: "", events, point: pointOf(rows), wards: [] };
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

export function buildAreas(prefecture: Prefecture, municipalities: readonly Municipality[]): Area[] {
  const own = municipalities.filter((row) => row.code.startsWith(prefecture.code));
  const groups = Map.groupBy(own, (row) => parentCode(row.code) ?? row.code);
  const areas = [...groups]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([code, rows]) => {
      const [firstRow] = rows;
      const self = rows.find((row) => row.code === code);
      const names = self ?? (firstRow ? cityName(firstRow) : { name_ja: "", name_en: "" });
      const wards = rows.filter((row) => row.code !== code).map((row) => areaOf(row.code, wardName(row), [row]));
      return { ...areaOf(code, { name_ja: names.name_ja, name_en: names.name_en }, rows), wards };
    });
  return withPaths(areas, `/areas/${prefectureSlug(prefecture)}`);
}
