import { isDate, type Lang } from "@/lib/dates";
import { STATES, TYPES, type EventType, type Scale, type State } from "@/lib/types";
import { coversMonth, rangeOf, WHENS } from "./when";

export const SCALES: readonly Scale[] = ["neighbourhood", "regional", "national"];
export const SORTS = ["best", "date", "distance"] as const;
export const RADII = [5, 10, 30, 50, 100, 200] as const;
export const PAGE_SIZE = 24;
export const MAX_PAGES = 5;

const MAX_PLACES = 3;
const NAMES = [
  "q",
  "when",
  "from",
  "to",
  "type",
  "scale",
  "platinum",
  "state",
  "undated",
  "prefecture",
  "city",
  "near",
  "radius_km",
  "sort",
  "offset",
  "page",
] as const;

export type Name = (typeof NAMES)[number];
export type Sort = (typeof SORTS)[number];
export type RawAddress = Record<string, string | string[] | undefined>;

export interface ListAddress {
  q?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  type?: EventType | undefined;
  scales: readonly Scale[];
  platinum: boolean;
  states: readonly State[];
  undated?: boolean | undefined;
  prefecture?: string | undefined;
  city?: string | undefined;
  near: readonly string[];
  radius?: number | undefined;
  sort?: Sort | undefined;
  offset: number;
  page: number;
}

interface ReadAddress {
  address: ListAddress;
  ignored: Name[];
  filtered: boolean;
}

type Convert<Value> = (text: string, reject: () => void) => Value | undefined;
type Take = <Value>(name: Name, convert: Convert<Value>) => Value | undefined;

const PREFECTURE = /^(0[1-9]|[1-3]\d|4[0-7])$/;
const CITY = /^\d{5}$/;
const POINT = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/;

function textOf(raw: RawAddress, name: Name): string {
  const value = raw[name];
  if (typeof value === "string") return value.trim();
  return (value ?? [])
    .filter(Boolean)
    .join(name === "near" ? ";" : ",")
    .trim();
}

function takeFrom(raw: RawAddress, ignored: Name[]): Take {
  return (name, convert) => {
    const text = textOf(raw, name);
    if (!text) return undefined;
    return convert(text, () => {
      if (!ignored.includes(name)) ignored.push(name);
    });
  };
}

function checked<Value>(read: (text: string) => Value | undefined): Convert<Value> {
  return (text, reject) => {
    const value = read(text);
    if (value === undefined) reject();
    return value;
  };
}

const oneOf = <Value extends string>(allowed: readonly Value[]) =>
  checked((text) => allowed.find((item) => item === text));

const date = checked((text) => (isDate(text) ? text : undefined));

const between = (min: number, max: number, whole: boolean) =>
  checked((text) => {
    const value = Number(text);
    const fits = value >= min && value <= max && (!whole || Number.isInteger(value));
    return fits ? value : undefined;
  });

function someOf<Value extends string>(allowed: readonly Value[]): Convert<readonly Value[]> {
  return (text, reject) => {
    const wanted = text.split(",").filter(Boolean);
    const known = allowed.filter((item) => wanted.includes(item));
    if (wanted.some((item) => !allowed.some((name) => name === item))) reject();
    return known.length === allowed.length ? [] : known;
  };
}

function pointText(text: string): string | undefined {
  const [, lat, lon] = POINT.exec(text) ?? [];
  if (lat === undefined || Math.abs(Number(lat)) > 90 || Math.abs(Number(lon)) > 180) return undefined;
  return `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
}

const points: Convert<readonly string[]> = (text, reject) => {
  const wanted = text.split(";").filter(Boolean);
  const known = [...new Set(wanted.map(pointText).filter((point) => point !== undefined))];
  if (wanted.length > MAX_PLACES || wanted.some((point) => !pointText(point))) reject();
  return known.slice(0, MAX_PLACES);
};

function readDates(take: Take, today: string): Pick<ListAddress, "from" | "to"> {
  const when = take("when", oneOf(WHENS));
  if (when && when !== "dates") return rangeOf(when, today);
  const from = take("from", date);
  const to = take(
    "to",
    checked((text) => (isDate(text) && (!from || text >= from) ? text : undefined)),
  );
  return { from, to };
}

function readArea(take: Take): Pick<ListAddress, "prefecture" | "city"> {
  const prefecture = take(
    "prefecture",
    checked((text) => (PREFECTURE.test(text) ? text : undefined)),
  );
  const city = take(
    "city",
    checked((text) => {
      if (PREFECTURE.test(text)) return text;
      return CITY.test(text) && (!prefecture || text.startsWith(prefecture)) ? text : undefined;
    }),
  );
  return city?.length === 2 ? { prefecture: city } : { prefecture: city?.slice(0, 2) ?? prefecture, city };
}

function readOrder(take: Take): Pick<ListAddress, "near" | "radius" | "sort"> {
  const near = take("near", points) ?? [];
  const sorts = near.length > 0 ? SORTS : SORTS.filter((sort) => sort !== "distance");
  const radius = take("radius_km", between(0.5, 300, false));
  return { near, radius: near.length > 0 ? radius : undefined, sort: take("sort", oneOf<Sort>(sorts)) };
}

const flag = (text: string) => (text === "1" ? true : text === "0" ? false : undefined);

export function showsUndated({ from, to, undated }: ListAddress, today: string): boolean {
  const start = from ?? (to && to >= today ? today : undefined);
  return undated ?? coversMonth({ from: start, to }, today);
}

export function readAddress(raw: RawAddress, today: string): ReadAddress {
  const ignored: Name[] = [];
  const take = takeFrom(raw, ignored);
  const types = take("type", someOf(TYPES)) ?? [];
  const address: ListAddress = {
    q: take("q", (text) => text.slice(0, 100)),
    ...readDates(take, today),
    type: types[0],
    scales: take("scale", someOf(SCALES)) ?? [],
    platinum: take("platinum", checked(flag)) ?? false,
    states: take("state", someOf(STATES)) ?? [],
    ...readArea(take),
    ...readOrder(take),
    offset: take("offset", between(0, 10_000, true)) ?? 0,
    page: take("page", between(1, MAX_PAGES, true)) ?? 1,
  };
  const undated = take("undated", checked(flag));
  if (undated !== showsUndated(address, today)) address.undated = undated;
  return { address, ignored, filtered: NAMES.some((name) => textOf(raw, name) !== "") };
}

export const sortOf = ({ sort, near }: ListAddress): Sort => sort ?? (near.length > 0 ? "best" : "date");

function entries(address: ListAddress): [Name, string | undefined][] {
  const { q, from, to, type, scales, platinum, states, undated, prefecture, city, near, radius, offset, page } =
    address;
  const sort = sortOf(address);
  return [
    ["q", q],
    ["from", from],
    ["to", to],
    ["type", type],
    ["scale", scales.join(",")],
    ["platinum", platinum ? "1" : undefined],
    ["state", states.join(",")],
    ["undated", undated === undefined ? undefined : String(Number(undated))],
    ["prefecture", city ? undefined : prefecture],
    ["city", city],
    ["near", near.join(";")],
    ["radius_km", radius?.toString()],
    ["sort", sort === sortOf({ ...address, sort: undefined }) ? undefined : sort],
    ["offset", offset > 0 ? String(offset) : undefined],
    ["page", page > 1 ? String(page) : undefined],
  ];
}

export function queryOf(address: ListAddress): string {
  const query = new URLSearchParams(entries(address).filter((entry): entry is [Name, string] => Boolean(entry[1])));
  return query.toString().replaceAll("%2C", ",").replaceAll("%3B", ";");
}

export function hrefOf(lang: Lang, address: ListAddress): string {
  const query = queryOf(address);
  return `/${lang}/list${query && `?${query}`}`;
}

export function changed(address: ListAddress, patch: Partial<ListAddress>): ListAddress {
  const isMoved = "from" in patch || "to" in patch;
  const next = { ...address, ...(isMoved && { undated: undefined }), offset: 0, page: 1, ...patch };
  if (next.near.length > 0) return next;
  return { ...next, radius: undefined, sort: next.sort === "distance" ? undefined : next.sort };
}

export function isNarrow({ q, city, platinum, scales, from, to }: ListAddress): boolean {
  return Boolean(q || city || platinum || scales.length > 0 || (from && from === to));
}
