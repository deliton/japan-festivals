import { isDate } from "./dates";
import type { Filters } from "./queries";
import { STATES, TYPES, type EventType, type State } from "./types";

export class BadRequest extends Error {}

export type Params = URLSearchParams;

export function number(params: Params, name: string, min: number, max: number, fallback?: number): number {
  const text = params.get(name);
  if (text === null || text.trim() === "") {
    if (fallback !== undefined) return fallback;
    throw new BadRequest(`${name} is required`);
  }
  const value = Number(text);
  if (!Number.isFinite(value) || value < min || value > max)
    throw new BadRequest(`${name} must be between ${min} and ${max}`);
  return value;
}

export function integer(params: Params, name: string, min: number, max: number, fallback?: number): number {
  const value = number(params, name, min, max, fallback);
  if (!Number.isInteger(value)) throw new BadRequest(`${name} must be a whole number`);
  return value;
}

export function choice<Value extends string>(
  params: Params,
  name: string,
  allowed: readonly Value[],
): Value | undefined {
  const text = params.get(name);
  if (!text) return undefined;
  if (!allowed.includes(text as Value)) throw new BadRequest(`${name} must be one of ${allowed.join(", ")}`);
  return text as Value;
}

function day(params: Params, name: string): string | undefined {
  const text = params.get(name);
  if (!text) return undefined;
  if (!isDate(text)) throw new BadRequest(`${name} must be a date like 2027-10-09`);
  return text;
}

function states(params: Params): State[] | undefined {
  const wanted = params.get("state")?.split(",").filter(Boolean) as State[] | undefined;
  if (wanted?.some((state) => !STATES.includes(state))) {
    throw new BadRequest(`state must be one of ${STATES.join(", ")}`);
  }
  return wanted;
}

function city(params: Params): string | undefined {
  const code = params.get("city") || undefined;
  if (code && !/^\d{5}$/.test(code)) throw new BadRequest("city must be a five digit municipality code");
  return code;
}

export function filters(params: Params): Filters {
  const from = day(params, "from");
  const to = day(params, "to");
  if (from && to && from > to) throw new BadRequest("from must not be after to");
  return {
    from,
    to,
    states: states(params),
    city: city(params),
    type: choice<EventType>(params, "type", TYPES),
    query: params.get("q")?.slice(0, 100) || undefined,
    undated: params.get("undated") !== "0",
  };
}

const CACHE = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

export function respond(request: Request, answer: (params: Params) => unknown, cache = CACHE): Response {
  try {
    return Response.json(answer(new URL(request.url).searchParams), { headers: { "Cache-Control": cache } });
  } catch (error) {
    if (error instanceof BadRequest) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
