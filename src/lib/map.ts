import type { DatabaseSync } from "node:sqlite";
import { clauseOf, type Filters, SUMMARY } from "./clauses";
import { all } from "./db";
import type { Bounds } from "./geo";
import type { EventSummary } from "./types";

export interface Cluster extends Bounds {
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

export const PIN_ZOOM = 14;
const CELLS_PER_TILE = 4;
const LAT_SHARE = 0.8;
const MAX_PINS = 500;

export function wholeCells(bounds: Bounds, zoom: number): Bounds {
  const lonCell = 360 / 2 ** zoom / CELLS_PER_TILE;
  const latCell = lonCell * LAT_SHARE;
  const down = (value: number, shift: number, cell: number) => Math.floor((value + shift) / cell) * cell - shift;
  const up = (value: number, shift: number, cell: number) => Math.ceil((value + shift) / cell) * cell - shift;
  return {
    west: down(bounds.west, 180, lonCell), south: down(bounds.south, 90, latCell),
    east: up(bounds.east, 180, lonCell), north: up(bounds.north, 90, latCell),
  };
}

export function mapEvents(db: DatabaseSync, asked: Bounds, zoom: number, filters: Filters): MapView {
  const { sql, values } = clauseOf(db, filters);
  const bounds = wholeCells(asked, zoom);
  const inside = "max_lat >= ? AND min_lat < ? AND max_lon >= ? AND min_lon < ?";
  const area = [bounds.south, bounds.north, bounds.west, bounds.east];
  const where = `event.id IN (SELECT id FROM event_position WHERE ${inside}) AND ${sql.join(" AND ")}`;
  if (zoom >= PIN_ZOOM) {
    const pins = all<EventSummary>(db, `${SUMMARY} WHERE ${where} ORDER BY is_platinum DESC, event.id LIMIT ${MAX_PINS + 1}`, [...area, ...values]);
    return { clusters: [], pins: pins.slice(0, MAX_PINS), truncated: pins.length > MAX_PINS };
  }
  const cell = 360 / 2 ** zoom / CELLS_PER_TILE;
  const clusters = all<Cluster>(
    db,
    `SELECT avg((min_lat + max_lat) / 2) AS lat, avg((min_lon + max_lon) / 2) AS lon, count(*) AS total,
       sum(type = 'matsuri') AS matsuri, sum(type = 'fireworks') AS fireworks,
       sum(state NOT IN ('confirmed', 'cancelled')) AS unconfirmed,
       min(min_lon) AS west, min(min_lat) AS south, max(max_lon) AS east, max(max_lat) AS north
     FROM event_position AS position
     JOIN event ON event.id = position.id
     JOIN occurrence ON occurrence.event_id = event.id
     WHERE ${inside} AND is_platinum = 0 AND ${sql.join(" AND ")}
     GROUP BY CAST((min_lat + 90) / ? AS INTEGER), CAST((min_lon + 180) / ? AS INTEGER)
     ORDER BY total DESC, lat, lon`,
    [...area, ...values, cell * LAT_SHARE, cell],
  );
  const pins = all<EventSummary>(db, `${SUMMARY} WHERE is_platinum = 1 AND ${where} ORDER BY event.id`, [...area, ...values]);
  return { clusters, pins, truncated: false };
}
