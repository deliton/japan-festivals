import { addDays, isDate, todayInJapan } from "./dates";
import type { Filters } from "./clauses";
import type { Point } from "./geo";
import { rankOf } from "./rank";
import { RANK_NAMES, SCALES, STATES, TYPES } from "./types";

export type ErrorCode = "bad_parameter" | "not_found";

export class RequestError extends Error {
  constructor(
    readonly kind: ErrorCode,
    message: string,
    readonly parameter: string | null = null,
  ) {
    super(message);
  }
}

const bad = (parameter: string, rule: string) => new RequestError("bad_parameter", `${parameter} ${rule}`, parameter);

export type Params = URLSearchParams;

export const FILTER_NAMES = [
  "from",
  "to",
  "type",
  "state",
  "scale",
  "tier",
  "prefecture",
  "city",
  "q",
  "undated",
  "near",
  "radius_km",
] as const;

function number(params: Params, name: string, min: number, max: number, fallback?: number): number {
  const given = params.get(name);
  if (given === null || given.trim() === "") {
    if (fallback !== undefined) return fallback;
    throw bad(name, "is required");
  }
  const value = Number(given);
  if (!Number.isFinite(value) || value < min || value > max) throw bad(name, `must be between ${min} and ${max}`);
  return value;
}

export function integer(params: Params, name: string, min: number, max: number, fallback?: number): number {
  const value = number(params, name, min, max, fallback);
  if (!Number.isInteger(value)) throw bad(name, "must be a whole number");
  return value;
}

export function choice<Value extends string>(
  params: Params,
  name: string,
  allowed: readonly Value[],
): Value | undefined {
  return choices(params, name, allowed, 1)?.[0];
}

function choices<Value extends string>(
  params: Params,
  name: string,
  allowed: readonly Value[],
  most: number,
): Value[] | undefined {
  const asked = params.get(name)?.split(",").filter(Boolean);
  if (!asked?.length) return undefined;
  const known = allowed.filter((value) => asked.includes(value));
  if (known.length !== new Set(asked).size || known.length > most)
    throw bad(name, `must be one of ${allowed.join(", ")}`);
  return known;
}

function flag(params: Params, name: string, fallback: boolean): boolean {
  const value = choice(params, name, ["0", "1"]);
  return value === undefined ? fallback : value === "1";
}

function day(params: Params, name: string): string | undefined {
  const given = params.get(name);
  if (!given) return undefined;
  if (!isDate(given)) throw bad(name, "must be a date like 2027-10-09");
  return given;
}

function code(params: Params, name: string, digits: number): string | undefined {
  const given = params.get(name);
  if (!given) return undefined;
  if (!new RegExp(`^\\d{${digits}}$`).test(given)) throw bad(name, `must have ${digits} digits`);
  return given;
}

export function text(params: Params, name: string): string | undefined {
  const value = params.get(name)?.trim();
  if (value && value.length > 100) throw bad(name, "must have at most 100 characters");
  return value || undefined;
}

function points(params: Params, name: string): Point[] {
  const asked = params.get(name)?.split(";").filter(Boolean) ?? [];
  if (asked.length > 3) throw bad(name, "takes at most three points");
  return asked.map((pair) => {
    const [lat, lon, ...rest] = pair.split(",").map((part) => (part.trim() === "" ? Number.NaN : Number(part)));
    const valid =
      lat !== undefined &&
      lon !== undefined &&
      rest.length === 0 &&
      lat >= 20 &&
      lat <= 46.5 &&
      lon >= 122 &&
      lon <= 154;
    if (!valid) throw bad(name, "must be lat,lon in Japan, several with a semicolon between them");
    return { lat, lon };
  });
}

export function filters(params: Params): Filters {
  const from = day(params, "from");
  const to = day(params, "to");
  if (from && to && from > to) throw bad("from", "must not be after to");
  const places = points(params, "near");
  const radiusKm = params.has("radius_km") ? number(params, "radius_km", 0.5, 300) : undefined;
  if (radiusKm && places.length === 0) throw bad("radius_km", "needs near");
  return {
    from,
    to,
    type: choice(params, "type", TYPES),
    states: choices(params, "state", STATES, STATES.length),
    scales: choices(params, "scale", SCALES, SCALES.length),
    tier: rankOf(choice(params, "tier", RANK_NAMES)),
    prefecture: code(params, "prefecture", 2),
    city: code(params, "city", 5),
    query: text(params, "q"),
    undated: flag(params, "undated", true),
    near: places.length > 0 ? { places, radiusKm } : undefined,
  };
}

export function upcoming(params: Params, today: string): Filters {
  const wanted = filters(params);
  return wanted.from || wanted.to ? wanted : { ...wanted, from: today };
}

export const rankingDay = (wanted: Filters, today: string) =>
  wanted.from && wanted.from > today ? wanted.from : today;

function secondsToMidnight(now: Date = new Date()): number {
  const tomorrow = Date.parse(`${addDays(todayInJapan(now), 1)}T00:00:00+09:00`);
  return Math.max(1, Math.ceil((tomorrow - now.getTime()) / 1000));
}

const BROWSER_SECONDS = 300;

function cacheFor(seconds: number): Record<string, string> {
  return { "Cache-Control": `public, max-age=${Math.min(BROWSER_SECONDS, seconds)}, s-maxage=${seconds}` };
}

export function answer(
  request: Request,
  known: readonly string[],
  work: (params: Params, today: string) => unknown,
): Response {
  const cache = cacheFor(secondsToMidnight());
  try {
    const params = new URL(request.url).searchParams;
    for (const name of params.keys()) {
      if (!known.includes(name)) throw bad(name.slice(0, 40), "is not a parameter of this address");
      if (params.getAll(name).length > 1) throw bad(name, "may be given once");
    }
    return Response.json(work(params, todayInJapan()), { headers: cache });
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    const { kind, parameter, message } = error;
    return Response.json(
      { error: { code: kind, parameter, message } },
      { status: kind === "not_found" ? 404 : 400, headers: cache },
    );
  }
}
