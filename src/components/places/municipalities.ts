import type { Lang } from "@/lib/dates";
import type { Point } from "@/lib/geo";
import type { Place } from "./store";

export type NamedPoint = Record<Lang, string> & Point;

export async function loadMunicipalities(lang: Lang): Promise<Place[]> {
  const answer = await fetch("/places.json");
  if (!answer.ok) throw new Error(`places answered ${answer.status}`);
  const points = (await answer.json()) as NamedPoint[];
  return points.map(({ lat, lon, [lang]: name }) => ({ name, lat, lon }));
}

const squash = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[\s,]/g, "");

type Match = (name: string, wanted: string) => boolean;

const MATCHES: readonly Match[] = [
  (name, wanted) => name === wanted,
  (name, wanted) => name.startsWith(wanted) || name.endsWith(wanted),
  (name, wanted) => name.includes(wanted),
];

export function findMunicipality(all: readonly Place[], text: string): Place | "unclear" | "uncovered" {
  const wanted = squash(text);
  if (!wanted || all.length === 0) return "unclear";
  for (const matches of MATCHES) {
    const [found, ...others] = all.filter((place) => matches(squash(place.name), wanted));
    if (found) return others.length > 0 ? "unclear" : found;
  }
  return "uncovered";
}
