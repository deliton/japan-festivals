import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { mapEvents, tooWide, wholeCells } from "@/lib/map";
import { must } from "@/lib/must";
import { listEvents } from "@/lib/queries";
import type { Filters } from "@/lib/clauses";
import { makeVersions, severalYears } from "./versions";
import { SAMPLE } from "./expectations";

const db = openDatabase(SAMPLE);
const japan = { west: 122, south: 24, east: 154, north: 46 };
const summer = { from: "2027-07-01", to: "2027-08-31" };

describe("clusters", () => {
  it.each([5, 9, 11, 13])("keeps every event inside a cluster at zoom %i", (zoom) => {
    const { clusters, pins } = mapEvents(db, japan, zoom, summer);
    const total = clusters.reduce((sum, cluster) => sum + cluster.total, 0);
    const placed = listEvents(db, summer, 1000).items.filter((event) => event.lat !== null).length;
    expect(total + pins.length).toBe(placed);
    expect(clusters.every((cluster) => cluster.matsuri + cluster.fireworks === cluster.total)).toBe(true);
  });

  it("gives the same clusters while the map moves inside a cell", () => {
    const zoom = 11;
    const whole = mapEvents(db, japan, zoom, summer).clusters;
    const { west, south, east, north } = { west: 135.041, south: 34.611, east: 135.152, north: 34.673 };
    const part = mapEvents(db, { west, south, east, north }, zoom, summer).clusters;
    expect(part.length).toBeGreaterThan(0);
    for (const cluster of part) expect(whole).toContainEqual(cluster);
    const cells = wholeCells({ west, south, east, north }, zoom);
    expect(cells.west <= west && cells.south <= south && cells.east >= east && cells.north >= north).toBe(true);
  });
});

describe("map area", () => {
  it("shows a festival once, however many years it has", () => {
    const years = severalYears();
    const once = listEvents(db, {}, 100).items.filter((event) => event.lat !== null).length;
    const far = mapEvents(years, japan, 5, {});
    expect(far.clusters.reduce((sum, cluster) => sum + cluster.total, far.pins.length)).toBe(once);
    const pins = mapEvents(years, japan, 14, { from: "2027-01-01" }).pins;
    expect(pins).toHaveLength(once);
    expect(new Set(pins.map((event) => event.year))).toEqual(new Set([2027]));
  });

  it("shows gold apart from the clusters, and every rank once a rank is asked for", () => {
    const ranked = makeVersions().copy(1);
    ranked.exec("UPDATE event SET tier = 1 WHERE id = 1212; UPDATE event SET tier = 2 WHERE id = 1205");
    const ids = (filters: Filters) => mapEvents(ranked, japan, 5, filters).pins.map((event) => event.id);
    expect(ids({})).toEqual([1045]);
    expect(ids({ tier: 2 })).toEqual([1045, 1205]);
    expect(ids({ tier: 1 })).toEqual([1045, 1205, 1212]);
    expect(mapEvents(ranked, japan, 5, { tier: 1 }).clusters).toEqual([]);
  });

  it("refuses an area far larger than a screen", () => {
    expect(tooWide(japan, 7)).toBe(false);
    expect(tooWide(japan, 10)).toBe(true);
    expect(tooWide({ west: 135, south: 34.6, east: 135.2, north: 34.8 }, 14)).toBe(false);
  });

  it("returns single events when zoomed in", () => {
    const { lat, lon } = must(listEvents(db, { query: "塩屋 盆踊り" }).items[0]) as { lat: number; lon: number };
    const { clusters, pins } = mapEvents(
      db,
      { west: lon - 0.005, south: lat - 0.005, east: lon + 0.005, north: lat + 0.005 },
      16,
      {},
    );
    expect(clusters).toEqual([]);
    expect(pins.map((event) => event.name_ja)).toContain("塩屋 盆踊り");
  });
});
