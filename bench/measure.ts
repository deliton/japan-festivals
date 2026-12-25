import { existsSync, statSync, writeFileSync } from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { must } from "@/lib/must";
import { eventDetail, listEvents, mapEvents, metaValue, nearEvents } from "@/lib/queries";

const FILES = [
  "private/db/yoibi.sqlite",
  "bench/out/synthetic-8500.sqlite",
  "bench/out/synthetic-8500-body.sqlite",
  "bench/out/synthetic-28000.sqlite",
  "bench/out/synthetic-28000-body.sqlite",
];
const OCTOBER = { from: "2027-10-01", to: "2027-10-31" };
const BUDGET_MS = 1200;

const QUERIES: Record<string, (db: DatabaseSync) => unknown> = {
  "list, one month, 30 rows": (db) => listEvents(db, OCTOBER, 30),
  "near Akashi, 20 km, best": (db) =>
    nearEvents(db, {
      lat: 34.649,
      lon: 134.993,
      radiusKm: 20,
      today: "2027-10-05",
      from: "2027-10-05",
      sort: "best",
      limit: 50,
    }),
  "near Tokyo, 20 km, best": (db) =>
    nearEvents(db, {
      lat: 35.681,
      lon: 139.767,
      radiusKm: 20,
      today: "2027-10-05",
      from: "2027-10-05",
      sort: "best",
      limit: 50,
    }),
  "map, all Japan, zoom 5": (db) => mapEvents(db, { west: 122, south: 24, east: 154, north: 46 }, 5, OCTOBER),
  "map, Kansai, zoom 9": (db) => mapEvents(db, { west: 134.2, south: 34, east: 136.3, north: 35.4 }, 9, OCTOBER),
  "map, streets, zoom 15": (db) => mapEvents(db, { west: 134.96, south: 34.64, east: 135, north: 34.68 }, 15, {}),
  "search 祭, 30 rows": (db) => listEvents(db, { query: "祭" }, 30),
  "search 三社神社": (db) => listEvents(db, { query: "三社神社" }, 30),
  "event page": (db) => eventDetail(db, must(listEvents(db, { query: "三社神社" }, 1).items[0]).id, "2027-10-05"),
};

const print = (line: string) => process.stdout.write(`${line}\n`);

function measure(db: DatabaseSync, run: (db: DatabaseSync) => unknown) {
  const times: number[] = [];
  const end = performance.now() + BUDGET_MS;
  while (times.length < 10 || (performance.now() < end && times.length < 500)) {
    const start = performance.now();
    run(db);
    times.push(performance.now() - start);
  }
  const first = must(times[0]);
  const sorted = times.toSorted((a, b) => a - b);
  const at = (share: number) => Number(must(sorted[Math.floor((sorted.length - 1) * share)]).toFixed(2));
  return { first_ms: Number(first.toFixed(2)), p50_ms: at(0.5), p95_ms: at(0.95), runs: times.length };
}

it("measures", () => {
  const results = FILES.filter(existsSync).map((file) => {
    const db = openDatabase(file);
    const events = db.prepare("SELECT count(*) AS total FROM event").get()?.total;
    const queries = Object.fromEntries(Object.entries(QUERIES).map(([name, run]) => [name, measure(db, run)]));
    return { file, synthetic: metaValue(db, "synthetic") !== "", events, bytes: statSync(file).size, queries };
  });
  expect(results.length).toBeGreaterThan(0);
  writeFileSync("bench/results.json", `${JSON.stringify({ node: process.version, results }, null, 2)}\n`);
  for (const { file, events, bytes, queries } of results) {
    print(`\n${file}: ${String(events)} events, ${(bytes / 1e6).toFixed(1)} MB`);
    for (const [name, times] of Object.entries(queries)) print(`${name}: ${JSON.stringify(times)}`);
  }
});
