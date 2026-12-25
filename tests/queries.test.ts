import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { areas } from "@/lib/areas";
import { listCredits, listSources } from "@/lib/credits";
import { countDays } from "@/lib/days";
import { distanceKm } from "@/lib/geo";
import { mapEvents, tooWide, wholeCells } from "@/lib/map";
import { countEvents, eventDetail, indexableEvents, isIndexable, listEvents } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import { score } from "@/lib/ranking";
import { tokens } from "@/lib/search";
import { suggest } from "@/lib/suggest";
import type { EventSummary } from "@/lib/types";
import { makeVersions } from "./versions";
import { expectFound, expectSearchLikeScan } from "./expectations";

const db = openDatabase("db/yoibi.sqlite");

function severalYears() {
  const copy = makeVersions().copy(1);
  copy.exec(`INSERT INTO occurrence SELECT id + 10, event_id, year + 1, replace(start_date, '2027', '2028'), replace(end_date, '2027', '2028'), month,
    state, NULL, NULL, checked_on FROM occurrence WHERE year = 2027`);
  return copy;
}
const TARUMI = { lat: 34.63, lon: 135.054 };
const named = (query: string) => listEvents(db, { query }).items;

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
    const day = (date: string) => countEvents(db, { from: date, to: date, undated: false });
    expect([27, 28, 29, 30].map((date) => day(`2027-08-${date}`))).toEqual([0, 3, 3, 0]);
    expect(day("2027-10-11")).toBe(1);
  });

  it("returns month-only events for their month and never for another", () => {
    const names = (from: string, to: string) => listEvents(db, { from, to, states: ["month_only"] }).items.map((event) => event.name_ja);
    expect(names("2027-10-20", "2027-10-21")).toEqual(["みなとHANABI"]);
    expect(names("2027-11-01", "2027-11-30")).toEqual([]);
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

describe("ranking", () => {
  const today = "2027-01-01";
  const all = { today, limit: 100 } as const;

  it("matches a full scan of what is near", () => {
    const near = { places: [TARUMI], radiusKm: 5 };
    const { items, total } = rankEvents(db, { near }, { ...all, sort: "distance" });
    const scan = listEvents(db, {}, 1000).items.filter((event) => event.lat !== null && distanceKm(TARUMI, { lat: event.lat, lon: event.lon! }) <= 5);
    expect(items.map((event) => event.occurrence_id).sort()).toEqual(scan.map((event) => event.occurrence_id).sort());
    expect(total).toBe(scan.length);
    expect(total).toBeGreaterThan(5);
    expect(items.every((event, index) => index === 0 || items[index - 1]!.distance_km! <= event.distance_km!)).toBe(true);
  });

  it("orders by date like the plain list", () => {
    const { items } = rankEvents(db, {}, { ...all, sort: "date" });
    expect(items.map((event) => event.start_date)).toEqual(listEvents(db, {}, 100).items.map((event) => event.start_date));
  });

  it("names the closest of several places and counts the others a little less than home", () => {
    const nagata = { lat: 34.66, lon: 135.15 };
    const { items } = rankEvents(db, { near: { places: [nagata, TARUMI] } }, { ...all, sort: "best" });
    expect(items).toHaveLength(26);
    expect(items.find((event) => event.name_ja === "塩屋 盆踊り")).toMatchObject({ near_index: 1 });
    expect(items.find((event) => event.name_ja === "真陽盆おどり大会")).toMatchObject({ near_index: 0 });
    const event = { is_platinum: 0, scale: "neighbourhood", state: "expected", month: 10, year: 2027, start_date: today, end_date: today } as const;
    expect(score(event, today, [0]) - score(event, today, [1000, 0])).toBeCloseTo(7);
  });

  it("folds a crowded day after its third neighbourhood event and loses nobody", () => {
    const crowded = makeVersions().copy(1);
    crowded.exec("UPDATE occurrence SET start_date = '2027-10-09', end_date = '2027-10-09', state = 'expected'");
    const { items, folded, total } = rankEvents(crowded, {}, { ...all, sort: "best", fold: true });
    const neighbours = items.filter((event) => event.scale === "neighbourhood");
    expect(neighbours).toHaveLength(3);
    expect(folded).toEqual([{ date: "2027-10-09", total: total - items.length, after: neighbours[2]!.occurrence_id }]);
    const first = rankEvents(crowded, {}, { today, sort: "best", fold: true, limit: 1 });
    expect(first).toMatchObject({ total: 26, next: 1, folded: [] });
  });

  it("scores the worked example of the design brief", () => {
    const base = { is_platinum: 0, scale: "neighbourhood", state: "expected", month: 10, year: 2027, end_date: "2027-10-10" } as EventSummary;
    const at = (change: Partial<EventSummary>, km: number) => score({ ...base, ...change }, "2027-10-05", [km]);
    expect(at({ start_date: "2027-10-10", scale: "regional" }, 6)).toBeCloseTo(76.5, 0);
    expect(at({ start_date: "2027-10-08" }, 1)).toBeCloseTo(75.8, 1);
    expect(at({ start_date: "2027-10-09", state: "uncertain" }, 2)).toBeCloseTo(68.1, 0);
    expect(at({ start_date: "2027-10-09", state: "cancelled" }, 0)).toBe(0);
    expect(score({ ...base, start_date: "2027-10-09", is_platinum: 1 }, "2027-10-05", [999, 187])).toBeCloseTo(70.8, 0);
  });
});

describe("ranking of what is over", () => {
  it("gives nothing for the date once a festival has ended", () => {
    const event = { is_platinum: 0, scale: "neighbourhood", state: "expected", month: 10, year: 2027, start_date: "2027-10-09", end_date: "2027-10-10" } as const;
    expect(score(event, "2027-10-10", []) - score(event, "2027-10-11", [])).toBeCloseTo(35);
    const month = { ...event, start_date: null, end_date: null };
    expect(score(month, "2027-10-31", []) - score(month, "2027-11-01", [])).toBeCloseTo(35);
  });
});

describe("days", () => {
  it("counts an event on each of its days and leaves cancelled ones out", () => {
    const { days, undated } = countDays(db, { from: "2027-08-14", to: "2027-08-15" });
    const total = (date: string) => countEvents(db, { from: date, to: date, undated: false });
    expect(days.map((day) => [day.date, day.total])).toEqual([["2027-08-14", total("2027-08-14")], ["2027-08-15", total("2027-08-15")]]);
    expect(undated).toEqual([{ month: "2027-08", total: 1 }]);
  });

  it("stays inside the asked range", () => {
    expect(countDays(db, { from: "2027-02-01", to: "2027-02-02" }).days.map((day) => day.date)).toEqual(["2027-02-01", "2027-02-02"]);
  });
});

describe("areas", () => {
  const { prefectures } = areas(db, 2027);
  const hyogo = prefectures.find((prefecture) => prefecture.code === "28")!;
  const city = (code: string) => hyogo.municipalities.find((item) => item.code === code)!;

  it("lists every prefecture, also the empty ones", () => {
    expect(prefectures).toHaveLength(47);
    expect(prefectures.find((prefecture) => prefecture.code === "01")).toMatchObject({ events: 0, municipalities: [] });
  });

  it("counts the wards inside their city", () => {
    const wards = hyogo.municipalities.filter((item) => item.parent === "28100");
    expect(city("28100").events).toBe(26);
    expect(city("28100")).toMatchObject({ lat: expect.closeTo(34.68, 1), lon: expect.closeTo(135.15, 1) });
    expect(wards.reduce((sum, ward) => sum + ward.events, 0)).toBe(26);
    expect(hyogo.months.reduce((sum, count) => sum + count, 0)).toBe(26);
    expect(listEvents(db, { city: "28100" }, 100).items).toHaveLength(26);
    expect(listEvents(db, { city: "28106" }, 100).items).toHaveLength(city("28106").events);
    expect(listEvents(db, { prefecture: "27" }).items).toEqual([]);
  });
});

describe("search field", () => {
  it("offers festivals and areas", () => {
    expect(suggest(db, "長田", "2027-01-01").areas.map((area) => area.code)).toEqual(["28106"]);
    expect(suggest(db, "kobe", "2027-01-01").areas[0]).toMatchObject({ code: "28100", events: 26 });
    expect(suggest(db, "ルミナリエ", "2028-01-01").events.map((event) => event.name_ja)).toEqual(["第32回 神戸ルミナリエ"]);
    const past = suggest(severalYears(), "ルミナリエ", "2030-01-01").events;
    expect(past.map((event) => event.year)).toEqual([2028]);
  });
});

describe("credits", () => {
  it("lists the photos with the festival they belong to", () => {
    const { items, total } = listCredits(db, {}, 10);
    expect(total).toBe(1);
    expect(items[0]).toMatchObject({ author: "Saigen Jiro", event_name_ja: "海神社 盆踊り" });
    expect(listCredits(db, { query: "saigen" }, 10).total).toBe(1);
    expect(listCredits(db, { query: "nobody" }, 10)).toEqual({ items: [], total: 0, next: null });
    expect(listCredits(db, { ids: [items[0]!.id] }, 10).total).toBe(1);
    expect(listCredits(db, { ids: [] }, 10).total).toBe(0);
  });

  it("lists the sources with their terms", () => {
    expect(listSources(db)).toMatchObject([{ id: "kobe-city", events: 26, terms: "CC-BY-4.0" }]);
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

  it("shows a festival once, however many years it has", () => {
    const years = severalYears();
    const once = listEvents(db, {}, 100).items.filter((event) => event.lat !== null).length;
    expect(mapEvents(years, japan, 5, {}).clusters.reduce((sum, cluster) => sum + cluster.total, 0)).toBe(once);
    const pins = mapEvents(years, japan, 14, { from: "2027-01-01" }).pins;
    expect(pins).toHaveLength(once);
    expect(new Set(pins.map((event) => event.year))).toEqual(new Set([2027]));
  });

  it("refuses an area far larger than a screen", () => {
    expect(tooWide(japan, 7)).toBe(false);
    expect(tooWide(japan, 10)).toBe(true);
    expect(tooWide({ west: 135, south: 34.6, east: 135.2, north: 34.8 }, 14)).toBe(false);
  });

  it("returns single events when zoomed in", () => {
    const { lat, lon } = named("塩屋 盆踊り")[0]! as { lat: number; lon: number };
    const { clusters, pins } = mapEvents(db, { west: lon - 0.005, south: lat - 0.005, east: lon + 0.005, north: lat + 0.005 }, 16, {});
    expect(clusters).toEqual([]);
    expect(pins.map((event) => event.name_ja)).toContain("塩屋 盆踊り");
  });
});

describe("detail", () => {
  it("gives the rule, the past dates and the sources", () => {
    const [event] = named("蓮池盆おどり大会");
    const detail = eventDetail(db, event!.id, "2027-01-01")!;
    expect(detail.occurrences).toMatchObject([{ start_date: "2027-08-29", end_date: "2027-08-29", state: "expected" }]);
    expect(detail.rule).toMatchObject({ kind: "nth_weekday", month: 8, nth: -1 });
    expect(detail.past).toHaveLength(1);
    expect(detail.sources).toMatchObject([{ terms: "CC-BY-4.0" }]);
    expect(detail.texts).toEqual([]);
    expect(eventDetail(db, 1, "2027-01-01")).toBeNull();
  });

  it("shows the next year of a festival, or the latest when all are over", () => {
    const years = severalYears();
    const { id } = named("蓮池盆おどり大会")[0]!;
    const shown = (today: string) => eventDetail(years, id, today)!.event.year;
    expect([shown("2027-01-01"), shown("2027-08-29"), shown("2027-08-30"), shown("2029-01-01")]).toEqual([2027, 2027, 2028, 2028]);
  });

  it("gives each image its kind, author and licence, and none where there is none", () => {
    const [shrine] = eventDetail(db, named("海神社 盆踊り")[0]!.id, "2027-01-01")!.images;
    expect(shrine).toMatchObject({ kind: "place", author: "Saigen Jiro", licence: "CC0", source_name: "Wikimedia Commons" });
    expect(shrine!.page_url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    expect(eventDetail(db, named("塩屋 盆踊り")[0]!.id, "2027-01-01")!.images).toEqual([]);
  });

  it("keeps registry-only pages out of search engines", () => {
    const ids = new Set(indexableEvents(db).map((event) => event.id));
    for (const event of listEvents(db, {}, 1000).items) expect(ids.has(event.id), event.name_ja).toBe(isIndexable(event));
  });
});
