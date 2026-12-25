import type { DatabaseSync } from "node:sqlite";
import { clauseOf, type Filters, SUMMARY } from "./clauses";
import { all } from "./db";
import { distanceKm, type Point } from "./geo";
import { must } from "./must";
import { type Rankable, score } from "./ranking";
import type { EventSummary, NearSummary } from "./types";

type Sort = "date" | "best" | "distance";

export interface RankOptions {
  sort: Sort;
  today: string;
  fold?: boolean;
  limit: number;
  offset?: number;
}

interface Folded {
  date: string;
  total: number;
  after: number;
}

export interface RankedPage {
  items: NearSummary[];
  total: number;
  next: number | null;
  folded: Folded[];
}

interface Candidate extends Rankable {
  id: number;
  occurrence_id: number;
  lat: number | null;
  lon: number | null;
}

interface Placed {
  row: Candidate;
  km: number | null;
  index: number | null;
  value: number;
}

const SHOWN_PER_DAY = 3;

const dateKey = ({ start_date, year, month }: Candidate) =>
  start_date ?? `${year}-${String(month ?? 99).padStart(2, "0")}-99`;
const byDate = (a: Placed, b: Placed) =>
  dateKey(a.row) < dateKey(b.row) ? -1 : dateKey(a.row) > dateKey(b.row) ? 1 : b.row.is_platinum - a.row.is_platinum;

const ORDER: Record<Sort, (a: Placed, b: Placed) => number> = {
  date: byDate,
  best: (a, b) => b.value - a.value,
  distance: (a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || byDate(a, b),
};

function placed(row: Candidate, places: Point[], today: string, sort: Sort): Placed {
  const { lat, lon } = row;
  const distances = lat === null || lon === null ? [] : places.map((place) => distanceKm(place, { lat, lon }));
  const km = distances.length > 0 ? Math.min(...distances) : null;
  return {
    row,
    km,
    index: km === null ? null : distances.indexOf(km),
    value: sort === "best" ? score(row, today, distances) : 0,
  };
}

function foldDays(rows: Placed[]): { kept: Placed[]; folded: Folded[] } {
  const days = new Map<string, { shown: number; after: number; total: number }>();
  const kept = rows.filter(({ row }) => {
    if (row.scale !== "neighbourhood" || row.is_platinum || !row.start_date) return true;
    const day = days.get(row.start_date) ?? { shown: 0, after: row.occurrence_id, total: 0 };
    days.set(row.start_date, day);
    if (day.shown === SHOWN_PER_DAY) {
      day.total += 1;
      return false;
    }
    day.shown += 1;
    day.after = row.occurrence_id;
    return true;
  });
  const folded = [...days]
    .filter(([, day]) => day.total > 0)
    .map(([date, { total, after }]) => ({ date, total, after }));
  return { kept, folded };
}

function summaries(db: DatabaseSync, rows: Placed[]): NearSummary[] {
  const wanted = JSON.stringify(rows.map(({ row }) => row.occurrence_id));
  const found = all<EventSummary>(db, `${SUMMARY} WHERE occurrence.id IN (SELECT value FROM json_each(?))`, [wanted]);
  const byId = new Map(found.map((event) => [event.occurrence_id, event]));
  return rows.map(({ row, km, index }) => ({
    ...must(byId.get(row.occurrence_id)),
    distance_km: km === null ? null : Math.round(km * 10) / 10,
    near_index: index,
  }));
}

export function rankEvents(
  db: DatabaseSync,
  filters: Filters,
  { sort, today, fold = false, limit, offset = 0 }: RankOptions,
): RankedPage {
  const { sql, values } = clauseOf(db, filters);
  const candidates = all<Candidate>(
    db,
    `SELECT event.id, occurrence.id AS occurrence_id, state, scale, is_platinum, start_date, end_date, month, year, lat, lon
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id WHERE ${sql.join(" AND ")}`,
    values,
  );
  const places = filters.near?.places ?? [];
  const rows = candidates
    .map((row) => placed(row, places, today, sort))
    .toSorted((a, b) => ORDER[sort](a, b) || a.row.occurrence_id - b.row.occurrence_id);
  const { kept, folded } = fold ? foldDays(rows) : { kept: rows, folded: [] };
  const page = kept.slice(offset, offset + limit);
  const shown = new Set(page.map(({ row }) => row.occurrence_id));
  return {
    items: summaries(db, page),
    total: rows.length,
    next: offset + limit < kept.length ? offset + limit : null,
    folded: folded.filter(({ after }) => shown.has(after)),
  };
}
