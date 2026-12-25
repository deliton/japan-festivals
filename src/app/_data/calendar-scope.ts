import type { Query } from "@/components/calendar/links";
import { all, database } from "@/lib/db";
import type { Point, Scope } from "./spans";

export type SearchParams = Record<string, string | string[] | undefined>;

export interface Chosen {
  scope: Scope;
  query: Query;
}

interface Municipality {
  code: string;
  name_ja: string;
  name_en: string;
  prefecture_ja: string;
  prefecture_en: string;
}

type Area = Extract<Scope, { kind: "area" }>;

const RADIUS_KM = 25;
const MOST_POINTS = 3;
const ALL: Chosen = { scope: { kind: "all" }, query: [] };

const cityOfWard = (name: string) => /^(.+市).+区$/.exec(name)?.[1];

function familyOf(rows: readonly Municipality[], code: string): string | undefined {
  const following = rows.find((row) => row.code > code);
  return following?.code.startsWith(code.slice(0, 3)) && code.endsWith("0") ? cityOfWard(following.name_ja) : undefined;
}

const codesOf = (rows: readonly Municipality[]) => new Set(rows.map((row) => row.code));

function prefectureOf(rows: readonly Municipality[], code: string): Area | null {
  const inside = rows.filter((row) => row.code.startsWith(code));
  const [first] = inside;
  if (!first) return null;
  return { kind: "area", codes: codesOf(inside), name_ja: first.prefecture_ja, name_en: first.prefecture_en };
}

function cityOf(rows: readonly Municipality[], code: string): Area | null {
  const exact = rows.find((row) => row.code === code);
  const family = exact?.name_ja ?? familyOf(rows, code);
  if (!family) return null;
  const wards = rows.filter((row) => row.code.startsWith(code.slice(0, 2)) && cityOfWard(row.name_ja) === family);
  const name = exact?.name_en ?? wards[0]?.name_en.split(", ").at(-1);
  if (!name) return null;
  return { kind: "area", codes: codesOf(exact ? [exact, ...wards] : wards), name_ja: family, name_en: name };
}

export const areaOf = (rows: readonly Municipality[], code: string): Area | null =>
  code.length === 2 ? prefectureOf(rows, code) : cityOf(rows, code);

function pointOf(text: string): Point | null {
  const match = /^(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(text);
  if (!match) return null;
  const lat = Math.round(Number(match[1]) * 100) / 100;
  const lon = Math.round(Number(match[2]) * 100) / 100;
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export function pointsOf(text: string): Point[] {
  const points = text.split(";").map(pointOf);
  const valid = points.filter((point) => point !== null);
  return valid.length === points.length && valid.length <= MOST_POINTS ? valid : [];
}

function near(text: string, radius: string | undefined): Chosen {
  const points = pointsOf(text);
  if (points.length === 0) return ALL;
  const wanted = Number(radius ?? RADIUS_KM);
  const radiusKm = wanted >= 0.5 && wanted <= 300 ? wanted : RADIUS_KM;
  const query: [string, string][] = [["near", points.map(({ lat, lon }) => `${lat},${lon}`).join(";")]];
  if (radiusKm !== RADIUS_KM) query.push(["radius_km", String(radiusKm)]);
  return { scope: { kind: "near", points, radiusKm }, query };
}

const municipalities = () =>
  all<Municipality>(
    database(),
    "SELECT code, name_ja, name_en, prefecture_ja, prefecture_en FROM municipality ORDER BY code",
  );

export const single = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

export function chosenScope(params: SearchParams): Chosen | null {
  const city = single(params.city);
  const code = city ?? single(params.prefecture);
  if (code !== undefined) {
    const scope = (city === undefined ? /^\d{2}$/ : /^\d{5}$/).test(code) ? areaOf(municipalities(), code) : null;
    return scope && { scope, query: [[city === undefined ? "prefecture" : "city", code]] };
  }
  return near(single(params.near) ?? "", single(params.radius_km));
}
