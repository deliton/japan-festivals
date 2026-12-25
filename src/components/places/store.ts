"use client";

import { useSyncExternalStore } from "react";

export interface Place {
  name: string;
  lat: number;
  lon: number;
}

export type Places = readonly (Place | null)[];

export const SLOTS = 3;
const KEY = "yoibi.places";
const EMPTY: Places = [null, null, null];

const listeners = new Set<() => void>();
let known: { raw: string | null; places: Places } = { raw: null, places: EMPTY };

function isPlace(value: unknown): value is Place {
  if (typeof value !== "object" || value === null) return false;
  const { name, lat, lon } = value as Partial<Place>;
  return typeof name === "string" && Number.isFinite(lat) && Number.isFinite(lon);
}

function parse(raw: string | null): Places {
  if (!raw) return EMPTY;
  try {
    const values: unknown = JSON.parse(raw);
    return Array.isArray(values) ? EMPTY.map((_, slot) => (isPlace(values[slot]) ? values[slot] : null)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return known.raw;
  }
}

function snapshot(): Places {
  const raw = read();
  if (raw !== known.raw) known = { raw, places: parse(raw) };
  return known.places;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function savePlace(slot: number, place: Place | null) {
  const places = snapshot().map((old, index) => (index === slot ? place : old));
  const raw = places.some(Boolean) ? JSON.stringify(places) : null;
  known = { raw, places };
  try {
    if (raw) window.localStorage.setItem(KEY, raw);
    else window.localStorage.removeItem(KEY);
  } catch {
    known = { raw: null, places };
  }
  for (const listener of listeners) listener();
}

export const usePlaces = (): Places => useSyncExternalStore(subscribe, snapshot, () => EMPTY);

export const nearParameter = (places: Places): string =>
  places
    .filter((place) => place !== null)
    .map(({ lat, lon }) => `${lat.toFixed(2)},${lon.toFixed(2)}`)
    .join(";");
