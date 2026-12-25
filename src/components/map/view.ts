import type { Places } from "@/components/places/store";
import { distanceKm } from "@/lib/ranking";
import type { MapPoint } from "./points";

export type Box = readonly [west: number, south: number, east: number, north: number];

interface Spot {
  lat: number;
  lon: number;
}

const JAPAN: Box = [128.5, 30.2, 146, 45.7];
const AROUND_KM = 20;

export function boxOf(spots: readonly Spot[]): Box {
  if (spots.length === 0) return JAPAN;
  const box: [number, number, number, number] = [180, 90, -180, -90];
  for (const { lat, lon } of spots) {
    box[0] = Math.min(box[0], lon);
    box[1] = Math.min(box[1], lat);
    box[2] = Math.max(box[2], lon);
    box[3] = Math.max(box[3], lat);
  }
  return box;
}

export function startBox(points: readonly MapPoint[], places: Places): Box {
  for (const place of places) {
    if (!place) continue;
    const near = points.filter(({ lat, lon }) => distanceKm(place.lat, place.lon, lat, lon) <= AROUND_KM);
    if (near.length > 0) return boxOf([place, ...near]);
  }
  return boxOf(points);
}

export const inBox = (box: Box, { lat, lon }: Spot): boolean =>
  lon >= box[0] && lat >= box[1] && lon <= box[2] && lat <= box[3];

export interface Nearest {
  slot: number;
  name: string;
  km: number;
}

export function nearestPlace(spot: { lat: number | null; lon: number | null }, places: Places): Nearest | null {
  const { lat, lon } = spot;
  if (lat === null || lon === null) return null;
  const all = places.flatMap((place, slot) =>
    place ? [{ slot, name: place.name, km: distanceKm(place.lat, place.lon, lat, lon) }] : [],
  );
  return all.toSorted((a, b) => a.km - b.km)[0] ?? null;
}
