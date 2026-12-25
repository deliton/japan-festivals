import { existsSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

let shared: DatabaseSync | undefined;

export function openDatabase(path: string): DatabaseSync {
  if (!existsSync(path)) throw new Error(`Database not found: ${path}`);
  const database = new DatabaseSync(path, { readOnly: true });
  database.exec("PRAGMA query_only = ON; PRAGMA mmap_size = 268435456;");
  return database;
}

export function database(): DatabaseSync {
  shared ??= openDatabase(process.env.YOIBI_DATABASE ?? join(process.cwd(), "db", "yoibi.sqlite"));
  return shared;
}

export function all<Row>(db: DatabaseSync, sql: string, values: SQLInputValue[] = []): Row[] {
  return db.prepare(sql).all(...values) as Row[];
}

export function first<Row>(db: DatabaseSync, sql: string, values: SQLInputValue[] = []): Row | undefined {
  return db.prepare(sql).get(...values) as Row | undefined;
}
