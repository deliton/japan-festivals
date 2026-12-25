import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { must } from "@/lib/must";
import {
  countEvents,
  eventDetail,
  indexableEvents,
  isIndexable,
  listEvents,
  mapEvents,
  nearEvents,
} from "@/lib/queries";
import { distanceKm, score } from "@/lib/ranking";
import { tokens } from "@/lib/search";
import type { EventSummary } from "@/lib/types";
import { expectFound, expectSearchLikeScan } from "./expectations";

const db = openDatabase("db/yoibi.sqlite");
const TARUMI = { lat: 34.63, lon: 135.054 };
const named = (query: string) => listEvents(db, { query }).items;

const day = (date: string) => countEvents(db, { from: date, to: date, undated: false });
const undatedNames = (from: string, to: string) =>
  listEvents(db, { from, to, states: ["month_only"] }).items.map((event) => event.name_ja);
const ids = (events: EventSummary[]) => events.map((event) => event.occurrence_id).toSorted((a, b) => a - b);

describe("search", () => {
  it("splits text like the build script", () => {
    const cases = JSON.parse(readFileSync("data/search-cases.json", "utf8")) as { text: string; tokens: string[] }[];
    for (const item of cases) expect(tokens(item.text)).toEqual(item.tokens);
  });

  it.each([
    ["ルミナリエ", "第32回 神戸ルミナリエ"],
    ["るみなりえ", "第32回 神戸ルミナリエ"],
    ["わたつみ", "海神社 盆踊り"],
    ["watatsumi", "海神社 盆踊り"],
    ["垂水 塩屋", "塩屋 盆踊り"],
  ])("finds %s", (query, name) => {
    expectFound(db, query, name);
  });

  it("agrees with a plain substring scan of the names", () => {
    expectSearchLikeScan(db, ["祭", "盆", "だんじり", "夏祭り", "春日神社"]);
  });

  it("does not break on odd input", () => {
    for (const query of ['"', "' OR 1=1 --", "* NEAR(", "()", "😀"]) expect(() => named(query)).not.toThrow();
    expect(named("()")).toEqual([]);
  });
});

describe("dates", () => {
  it("counts the events of a day", () => {
    expect([27, 28, 29, 30].map((date) => day(`2027-08-${date}`))).toEqual([0, 3, 3, 0]);
    expect(day("2027-10-11")).toBe(1);
  });

  it("returns month-only events for their month and never for another", () => {
    expect(undatedNames("2027-10-20", "2027-10-21")).toEqual(["みなとHANABI"]);
    expect(undatedNames("2027-11-01", "2027-11-30")).toEqual([]);
  });

  it("pages without gaps or repeats", () => {
    const seen: number[] = [];
    let offset: number | null = 0;
    while (offset !== null) {
      const page = listEvents(db, {}, 7, offset);
      seen.push(...page.items.map((event) => event.occurrence_id));
      offset = page.next;
    }
    expect(new Set(seen).size).toBe(26);
    expect(seen.length).toBe(26);
  });
});

describe("near", () => {
  it("matches a full scan", () => {
    const near = nearEvents(db, { ...TARUMI, radiusKm: 5, today: "2027-01-01", sort: "distance", limit: 1000 });
    const scan = listEvents(db, {}, 1000).items.filter(
      (event) =>
        event.lat !== null && Math.round(distanceKm(TARUMI.lat, TARUMI.lon, event.lat, must(event.lon)) * 10) / 10 <= 5,
    );
    expect(ids(near)).toEqual(ids(scan));
    expect(near.length).toBeGreaterThan(5);
    expect(near.every((event, index) => index === 0 || must(near[index - 1]).distance_km <= event.distance_km)).toBe(
      true,
    );
  });

  it("scores the worked example of the design brief", () => {
    const base = { is_platinum: 0, scale: "neighbourhood", state: "expected", month: 10, year: 2027 } as EventSummary;
    const at = (change: Partial<EventSummary>, km: number) => score({ ...base, ...change }, "2027-10-05", km);
    expect(at({ start_date: "2027-10-10", scale: "regional" }, 6)).toBeCloseTo(76.5, 0);
    expect(at({ start_date: "2027-10-08" }, 1)).toBeCloseTo(75.8, 1);
    expect(at({ start_date: "2027-10-09", state: "uncertain" }, 2)).toBeCloseTo(68.1, 0);
    expect(at({ start_date: "2027-10-09", is_platinum: 1 }, 187)).toBeCloseTo(74.5, 0);
    expect(at({ start_date: "2027-10-09", state: "cancelled" }, 0)).toBe(0);
  });
});

describe("map", () => {
  const japan = { west: 122, south: 24, east: 154, north: 46 };
  const summer = { from: "2027-07-01", to: "2027-08-31" };

  it.each([5, 9, 11, 13])("keeps every event inside a cluster at zoom %i", (zoom) => {
    const { clusters, pins } = mapEvents(db, japan, zoom, summer);
    const total = clusters.reduce((sum, cluster) => sum + cluster.total, 0);
    const placed = listEvents(db, summer, 1000).items.filter((event) => event.lat !== null).length;
    expect(total + pins.length).toBe(placed);
    expect(clusters.every((cluster) => cluster.matsuri + cluster.fireworks === cluster.total)).toBe(true);
  });

  it("returns single events when zoomed in", () => {
    const { lat, lon } = must(named("塩屋 盆踊り")[0]) as { lat: number; lon: number };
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

describe("detail", () => {
  it("gives the rule, the past dates and the sources", () => {
    const [event] = named("蓮池盆おどり大会");
    const detail = must(eventDetail(db, must(event).id, "2027-01-01"));
    expect(detail.occurrences).toMatchObject([{ start_date: "2027-08-29", end_date: "2027-08-29", state: "expected" }]);
    expect(detail.rule).toMatchObject({ kind: "nth_weekday", month: 8, nth: -1 });
    expect(detail.past).toHaveLength(1);
    expect(detail.sources).toMatchObject([{ terms: "CC-BY-4.0" }]);
    expect(detail.texts).toEqual([]);
    expect(eventDetail(db, 1, "2027-01-01")).toBeNull();
  });

  it("gives each image its kind, author and licence, and none where there is none", () => {
    const [shrine] = must(eventDetail(db, must(named("海神社 盆踊り")[0]).id, "2027-01-01")).images;
    expect(shrine).toMatchObject({
      kind: "place",
      author: "Saigen Jiro",
      licence: "CC0",
      source_name: "Wikimedia Commons",
    });
    expect(shrine?.page_url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    expect(must(eventDetail(db, must(named("塩屋 盆踊り")[0]).id, "2027-01-01")).images).toEqual([]);
  });

  it("keeps registry-only pages out of search engines", () => {
    const shown = new Set(indexableEvents(db).map((event) => event.id));
    for (const event of listEvents(db, {}, 1000).items)
      expect(shown.has(event.id), event.name_ja).toBe(isIndexable(event));
  });
});
