import type { Filters } from "@/lib/clauses";
import { REGIONS } from "./prefectures";

export type AreaKind = "japan" | "region" | "prefecture" | "city";

const LENGTHS: Record<number, AreaKind> = { 2: "prefecture", 5: "city" };

export function kindOf(code: string | null): AreaKind {
  if (code === null) return "japan";
  return /^\d+$/.test(code) ? (LENGTHS[code.length] ?? "city") : "region";
}

const REGION_OF = new Map(REGIONS.flatMap(({ code, prefectures }) => prefectures.map((inside) => [inside.code, code])));

export function areasAround(municipality: string): string[] {
  const prefecture = municipality.slice(0, 2);
  return [prefecture, REGION_OF.get(prefecture)].filter((code) => code !== undefined);
}

const codesIn = (region: string): string[] =>
  REGIONS.filter(({ code }) => code === region).flatMap(({ prefectures }) => prefectures.map(({ code }) => code));

export function areaFilters(code: string | null): Pick<Filters, "prefectures" | "prefecture" | "city"> {
  if (code === null) return {};
  const kind = kindOf(code);
  if (kind === "region") return { prefectures: codesIn(code) };
  return kind === "prefecture" ? { prefecture: code } : { city: code };
}
