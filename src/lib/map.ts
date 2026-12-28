import type { DatabaseSync } from "node:sqlite";
import { clauseOf, type Filters, SUMMARY } from "./clauses";
import { all } from "./db";
import type { Bounds } from "./geo";
import { type EventSummary, GOLD } from "./types";

interface Cluster extends Bounds {
  lat: number;
  lon: number;
  total: number;
  matsuri: number;
  fireworks: number;
  unconfirmed: number;
}

export interface MapView {
  clusters: Cluster[];
  pins: EventSummary[];
  truncated: boolean;
}

const PIN_ZOOM = 14;
const CELLS_PER_TILE = 4;
const LAT_SHARE = 0.8;
const MAX_PINS = 500;
const MAX_CELLS = 128;
const MAX_CLUSTERS = 3000;

const down = (value: number, shift: number, cell: number) => Math.floor((value + shift) / cell) * cell - shift;
const up = (value: number, shift: number, cell: number) => Math.ceil((value + shift) / cell) * cell - shift;

export function wholeCells(bounds: Bounds, zoom: number): Bounds {
  const lonCell = 360 / 2 ** zoom / CELLS_PER_TILE;
  const latCell = lonCell * LAT_SHARE;
  return {
    west: down(bounds.west, 180, lonCell),
    south: down(bounds.south, 90, latCell),
    east: up(bounds.east, 180, lonCell),
    north: up(bounds.north, 90, latCell),
  };
}

const across = (from: number, to: number, cell: number) => Math.round((to - from) / cell);

export function tooWide(asked: Bounds, zoom: number): boolean {
  const { west, south, east, north } = wholeCells(asked, zoom);
  const cell = 360 / 2 ** zoom / CELLS_PER_TILE;
  return Math.max(across(west, east, cell), across(south, north, cell * LAT_SHARE)) > MAX_CELLS;
}

export function mapEvents(db: DatabaseSync, asked: Bounds, zoom: number, filters: Filters): MapView {
  const { sql, values } = clauseOf(db, filters);
  const { west, south, east, north } = wholeCells(asked, zoom);
  const sides = [south, north, west, east];
  const once = `occurrence.id IN (
    SELECT min(occurrence.id) FROM event_position AS position
    JOIN event ON event.id = position.id JOIN place ON place.id = place_id JOIN occurrence ON occurrence.event_id = event.id
    WHERE max_lat >= ? AND min_lat <= ? AND max_lon >= ? AND min_lon <= ? AND lat >= ? AND lat < ? AND lon >= ? AND lon < ? AND ${sql.join(" AND ")}
    GROUP BY event.id)`;
  const alone = filters.tier ?? GOLD;
  const asking = [...sides, ...sides, ...values];
  if (zoom >= PIN_ZOOM) {
    const pins = all<EventSummary>(
      db,
      `${SUMMARY} WHERE ${once} ORDER BY tier DESC, event.id LIMIT ${MAX_PINS + 1}`,
      asking,
    );
    return { clusters: [], pins: pins.slice(0, MAX_PINS), truncated: pins.length > MAX_PINS };
  }
  const cell = 360 / 2 ** zoom / CELLS_PER_TILE;
  const clusters = all<Cluster>(
    db,
    `SELECT avg(lat) AS lat, avg(lon) AS lon, count(*) AS total,
       sum(type = 'matsuri') AS matsuri, sum(type = 'fireworks') AS fireworks,
       sum(state NOT IN ('confirmed', 'cancelled')) AS unconfirmed,
       min(lon) AS west, min(lat) AS south, max(lon) AS east, max(lat) AS north
     FROM occurrence JOIN event ON event.id = event_id JOIN place ON place.id = place_id
     WHERE tier < ${alone} AND ${once}
     GROUP BY CAST((place.lat + 90) / ? AS INTEGER), CAST((place.lon + 180) / ? AS INTEGER)
     ORDER BY total DESC, 1, 2 LIMIT ${MAX_CLUSTERS + 1}`,
    [...asking, cell * LAT_SHARE, cell],
  );
  const pins = all<EventSummary>(db, `${SUMMARY} WHERE tier >= ${alone} AND ${once} ORDER BY event.id`, asking);
  return { clusters: clusters.slice(0, MAX_CLUSTERS), pins, truncated: clusters.length > MAX_CLUSTERS };
}
