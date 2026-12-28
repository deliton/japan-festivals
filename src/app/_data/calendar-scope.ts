import { NEAR_KM, type Query } from "@/components/calendar/links";
import { all, database } from "@/lib/db";
import type { Point } from "@/lib/geo";
import { RANK_NAMES, type RankName } from "@/lib/types";
import type { Scope } from "./spans";

export type SearchParams = Record<string, string | string[] | undefined>;

export interface Chosen {
  scope: Scope;
  tier?: RankName | undefined;
  query: Query;
}

interface Municipality {
  code: string;
  parent: string | null;
  name_ja: string;
  name_en: string;
  prefecture_ja: string;
  prefecture_en: string;
}

type Area = Extract<Scope, { kind: "area" }>;

const MOST_POINTS = 3;
const ALL: Chosen = { scope: { kind: "all" }, query: [] };

export function areaOf(rows: readonly Municipality[], code: string): Area | null {
  const inside = rows.filter((row) => row.code.startsWith(code) || row.parent === code);
  const [first] = inside;
  if (!first) return null;
  const { name_ja, name_en, prefecture_ja, prefecture_en } = first;
  const names = code.length === 2 ? { name_ja: prefecture_ja, name_en: prefecture_en } : { name_ja, name_en };
  return { kind: "area", codes: new Set(inside.map((row) => row.code)), ...names };
}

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
  const wanted = Number(radius ?? NEAR_KM);
  const radiusKm = wanted >= 0.5 && wanted <= 300 ? wanted : NEAR_KM;
  const query: [string, string][] = [["near", points.map(({ lat, lon }) => `${lat},${lon}`).join(";")]];
  if (radiusKm !== NEAR_KM) query.push(["radius_km", String(radiusKm)]);
  return { scope: { kind: "near", points, radiusKm }, query };
}

export const areaNamed = (code: string): Area | null =>
  areaOf(
    all<Municipality>(
      database(),
      "SELECT code, parent_code AS parent, name_ja, name_en, prefecture_ja, prefecture_en FROM municipality ORDER BY code",
    ),
    code,
  );

export const single = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

function chosenPlace(params: SearchParams): Chosen | null {
  const city = single(params.city);
  const code = city ?? single(params.prefecture);
  if (code !== undefined) {
    const scope = (city === undefined ? /^\d{2}$/ : /^\d{5}$/).test(code) ? areaNamed(code) : null;
    return scope && { scope, query: [[city === undefined ? "prefecture" : "city", code]] };
  }
  return near(single(params.near) ?? "", single(params.radius_km));
}

export function chosenScope(params: SearchParams): Chosen | null {
  const place = chosenPlace(params);
  const asked = single(params.tier);
  const tier = RANK_NAMES.find((name) => name === asked);
  return place && tier ? { ...place, tier, query: [...place.query, ["tier", tier]] } : place;
}
