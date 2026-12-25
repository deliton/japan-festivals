"use client";

import { useSyncExternalStore } from "react";
import { isLang } from "@/lib/dates";
import type { Point } from "@/lib/geo";
import { PLACES } from "./copy";
import { keep } from "./keep";

export interface Place extends Point {
  name: string;
}

export type Places = readonly (Place | null)[];

export interface Origin extends Place {
  slot: number;
}

const EMPTY: Places = [null, null, null];
const HERE_SLOT = EMPTY.length;
const HERE_NAMES: readonly string[] = [PLACES.ja.here, PLACES.en.here];

function hereName(): string {
  const { lang } = document.documentElement;
  return PLACES[isLang(lang) ? lang : "ja"].here;
}

function pointOf(value: unknown): Point | null {
  if (typeof value !== "object" || value === null) return null;
  const { lat, lon } = value as Partial<Point>;
  return typeof lat === "number" && typeof lon === "number" ? { lat, lon } : null;
}

function placeOf(value: unknown): Place | null {
  const point = pointOf(value);
  const name = point && (value as Partial<Place>).name;
  if (typeof name !== "string") return null;
  return point && { name: HERE_NAMES.includes(name) ? hereName() : name, ...point };
}

function json(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

function parsePlaces(raw: string | null): Places {
  const values = json(raw);
  return Array.isArray(values) ? EMPTY.map((_, slot) => placeOf(values[slot])) : EMPTY;
}

function parseHere(raw: string | null): Place | null {
  const point = pointOf(json(raw));
  return point && { name: hereName(), ...point };
}

const saved = keep(() => window.localStorage, "yoibi.places", parsePlaces);
const visit = keep(() => window.sessionStorage, "yoibi.here", parseHere);

export const readPlaces = saved.read;

export const isInJapan = ({ lat, lon }: Point): boolean => lat >= 20 && lat <= 46.5 && lon >= 122 && lon <= 154;

export const usePlaces = (): Places => useSyncExternalStore(saved.subscribe, readPlaces, () => EMPTY);

export const useVisit = (): Place | null => useSyncExternalStore(visit.subscribe, visit.read, () => null);

export function useKnown(): readonly Origin[] {
  const set = usePlaces().flatMap((place, slot) => (place ? [{ slot, ...place }] : []));
  const here = useVisit();
  return here && isInJapan(here) ? [{ slot: HERE_SLOT, ...here }, ...set] : set;
}

export function useOrigins(): readonly Origin[] {
  const known = useKnown();
  return known[0]?.slot === HERE_SLOT ? known.slice(0, 1) : known;
}

export function visitFrom(point: Point | null) {
  visit.write(point && JSON.stringify(point), point && { name: hereName(), ...point });
}

export function savePlace(slot: number, place: Place | null) {
  const places = readPlaces().map((old, index) => (index === slot ? place : old));
  saved.write(places.some(Boolean) ? JSON.stringify(places) : null, places);
  visitFrom(null);
}

export const nearParameter = (places: Places): string =>
  places
    .filter((place) => place !== null)
    .filter(isInJapan)
    .map(({ lat, lon }) => `${lat.toFixed(2)},${lon.toFixed(2)}`)
    .join(";");
