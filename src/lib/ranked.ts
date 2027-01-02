import type { DatabaseSync } from "node:sqlite";
import { clauseOf, type Filters, SUMMARY } from "./clauses";
import { all } from "./db";
import type { Point } from "./geo";
import { must } from "./must";
import { distancesTo, listDay, type Rankable, score } from "./ranking";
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
  day: string;
  value: number;
}

const SHOWN_PER_DAY = 3;

const byValue = (a: Placed, b: Placed) => b.value - a.value;
const byDate = (a: Placed, b: Placed) => (a.day < b.day ? -1 : a.day > b.day ? 1 : byValue(a, b));

const ORDER: Record<Sort, (a: Placed, b: Placed) => number> = {
  date: byDate,
  best: byValue,
  distance: (a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || byValue(a, b),
};

function placed(row: Candidate, places: Point[], today: string): Placed {
  const distances = distancesTo(row, places);
  const km = distances.length > 0 && row.lat !== null && row.lon !== null ? Math.min(...distances) : null;
  return {
    row,
    km,
    index: km === null ? null : distances.indexOf(km),
    day: listDay(row, today),
    value: score(row, today, distances),
  };
}

export const inOrder = (rows: Candidate[], places: Point[], today: string, sort: Sort): Placed[] =>
  rows
    .map((row) => placed(row, places, today))
    .toSorted((a, b) => ORDER[sort](a, b) || a.row.occurrence_id - b.row.occurrence_id);

function foldDays(rows: Placed[]): { kept: Placed[]; folded: Folded[] } {
  const days = new Map<string, { shown: number; after: number; total: number }>();
  const kept = rows.filter(({ row, day: date }) => {
    if (row.scale !== "neighbourhood" || row.tier || !row.start_date) return true;
    const day = days.get(date) ?? { shown: 0, after: row.occurrence_id, total: 0 };
    days.set(date, day);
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
    `SELECT event.id, occurrence.id AS occurrence_id, state, scale, tier, start_date, end_date, month, year, lat, lon
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id WHERE ${sql.join(" AND ")}`,
    values,
  );
  const rows = inOrder(candidates, filters.near?.places ?? [], today, sort);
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
