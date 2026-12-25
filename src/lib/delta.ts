import { createHash } from "node:crypto";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { gunzipSync } from "node:zlib";
import { all } from "./db";
import { indexed } from "./search";

type Cell = string | number | null | { base64: string };

interface TableChange {
  columns: string[];
  upsert: Cell[][];
  delete: (string | number)[];
}

export interface Delta {
  format: number;
  schema_version: number;
  from: string;
  to: string;
  updated_on: string;
  tables: Record<string, TableChange>;
}

const TABLES = [
  "municipality",
  "source",
  "place",
  "event",
  "old_address",
  "event_text",
  "event_fact",
  "rule",
  "occurrence",
  "past_date",
  "event_source",
  "image",
  "event_image",
  "platinum_criterion",
];
const DELTA_TABLES = [...TABLES, "place_text", "kind_text"];

const SEARCH_ROW = `
  SELECT event.id, event.name_ja, event.name_reading, event.name_en, title_ja, title_en, highlight_ja, place.name_ja, place.name_reading,
    place.name_en, town_ja, town_en, municipality.name_ja, municipality.name_en, lat, lon
  FROM event JOIN place ON place.id = place_id JOIN municipality ON code = municipality_code WHERE event.id = ?`;

export function readDelta(content: Uint8Array, sha256: string): Delta {
  const actual = createHash("sha256").update(content).digest("hex");
  if (actual !== sha256) throw new Error("The delta file is damaged");
  return JSON.parse(gunzipSync(content).toString("utf8")) as Delta;
}

const columnsOf = (db: DatabaseSync, table: string) =>
  all<{ name: string; type: string }>(db, `PRAGMA table_info(${table})`);

export function contentHash(db: DatabaseSync): string {
  const digest = createHash("sha256");
  for (const table of TABLES) {
    const columns = columnsOf(db, table)
      .filter(({ type }) => type !== "BLOB")
      .map(({ name }) => name);
    digest.update(`${table}\n`);
    const fields = columns
      .map((name) => `CASE typeof(${name}) WHEN 'real' THEN printf('%.6f', ${name}) ELSE quote(${name}) END`)
      .join(` || char(31) || `);
    for (const row of db.prepare(`SELECT ${fields} AS line FROM ${table} ORDER BY ${columns[0]}`).iterate()) {
      digest.update(`${(row as { line: string }).line}\n`);
    }
  }
  return digest.digest("hex");
}

function meta(db: DatabaseSync): Map<string, string> {
  return new Map(
    all<{ key: string; value: string }>(db, "SELECT key, value FROM meta").map((row) => [row.key, row.value]),
  );
}

const ids = (db: DatabaseSync, sql: string, values: SQLInputValue[]) =>
  all<{ id: number }>(db, sql, values).map(({ id }) => id);

function touched(db: DatabaseSync, delta: Delta): Set<number> {
  const found = new Set<number>();
  const keys = (table: string) => {
    const change = delta.tables[table];
    return change ? [...change.upsert.map((row) => row[0] as string | number), ...change.delete] : [];
  };
  for (const key of keys("event")) found.add(key as number);
  for (const key of keys("place")) {
    for (const id of ids(db, "SELECT id FROM event WHERE place_id = ?", [key])) found.add(id);
  }
  for (const key of keys("municipality")) {
    const sql = "SELECT event.id FROM event JOIN place ON place.id = place_id WHERE municipality_code = ?";
    for (const id of ids(db, sql, [key])) found.add(id);
  }
  return found;
}

function indexRow(db: DatabaseSync, id: number, action: "add" | "remove"): void {
  const statement = db.prepare(SEARCH_ROW);
  statement.setReturnArrays(true);
  const row = statement.get(id) as unknown as (string | number | null)[] | undefined;
  if (!row) return;
  const texts = row.slice(1, 14) as (string | null)[];
  const name = indexed(...texts.slice(0, 6));
  const place = indexed(...texts.slice(6));
  const [lat, lon] = row.slice(14) as (number | null)[];
  if (action === "remove") {
    db.prepare("INSERT INTO event_search (event_search, rowid, name, place, body) VALUES ('delete', ?, ?, ?, '')").run(
      id,
      name,
      place,
    );
    db.prepare("DELETE FROM event_position WHERE id = ?").run(id);
    return;
  }
  db.prepare("INSERT INTO event_search (rowid, name, place, body) VALUES (?, ?, ?, '')").run(id, name, place);
  if (lat != null && lon != null)
    db.prepare("INSERT INTO event_position VALUES (?, ?, ?, ?, ?)").run(id, lat, lat, lon, lon);
}

function cell(value: Cell): SQLInputValue {
  return value !== null && typeof value === "object" ? Buffer.from(value.base64, "base64") : value;
}

function changeTable(db: DatabaseSync, table: string, change: TableChange): void {
  const columns = columnsOf(db, table).map(({ name }) => name);
  if (columns.join() !== change.columns.join()) throw new Error(`The delta does not fit table ${table}`);
  const remove = db.prepare(`DELETE FROM ${table} WHERE ${columns[0]} = ?`);
  for (const key of change.delete) remove.run(key);
  const insert = db.prepare(
    `REPLACE INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
  );
  for (const row of change.upsert) insert.run(...row.map(cell));
}

function refuseMismatch(before: Map<string, string>, delta: Delta): void {
  if (delta.format !== 2 || Number(before.get("schema_version")) !== delta.schema_version) {
    throw new Error("The delta needs another schema");
  }
  if (before.get("content_sha256") !== delta.from) throw new Error("The delta starts from another version");
  const unknown = Object.keys(delta.tables).filter((name) => !DELTA_TABLES.includes(name));
  if (unknown.length > 0) throw new Error(`Unknown tables: ${unknown.join(", ")}`);
}

function changeContent(db: DatabaseSync, delta: Delta): void {
  const old = touched(db, delta);
  for (const id of old) indexRow(db, id, "remove");
  for (const table of DELTA_TABLES) {
    const change = delta.tables[table];
    if (change) changeTable(db, table, change);
  }
  for (const id of new Set([...old, ...touched(db, delta)])) indexRow(db, id, "add");
  if (contentHash(db) !== delta.to) throw new Error("The result does not match the published version");
  const save = db.prepare("UPDATE meta SET value = ? WHERE key = ?");
  save.run(delta.to, "content_sha256");
  save.run(delta.updated_on, "updated_on");
}

export function applyDelta(db: DatabaseSync, delta: Delta): void {
  refuseMismatch(meta(db), delta);
  db.exec("BEGIN IMMEDIATE; PRAGMA defer_foreign_keys = ON;");
  try {
    changeContent(db, delta);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
