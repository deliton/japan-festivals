import { describe, expect, test } from "vitest";
import { areaOf, pointsOf } from "@/app/_data/calendar-scope";
import {
  addMonths,
  calendarRange,
  countSpans,
  countYear,
  defaultDay,
  inScope,
  monthBounds,
  neighbours,
  openingMonth,
  type Scope,
  type Span,
} from "@/app/_data/spans";
import { lanternHeight } from "@/components/calendar/year-bar";

const span = (start: string | null, end = start, rest: Partial<Span> = {}): Span => ({
  start_date: start,
  end_date: end,
  year: 2027,
  month: 10,
  state: start ? "expected" : "month_only",
  has_fireworks: 0,
  is_platinum: 0,
  city_code: "28203",
  lat: 34.65,
  lon: 134.99,
  ...rest,
});

const row = (code: string, name_ja: string, name_en: string, parent: string | null = null) => ({
  code,
  parent,
  name_ja,
  name_en,
  prefecture_ja: "兵庫県",
  prefecture_en: "Hyogo",
});

const near = (radiusKm: number): Scope => ({ kind: "near", points: [{ lat: 34.65, lon: 134.98 }], radiusKm });
const TAKAYAMA = { lat: 36.14, lon: 137.26, city_code: "21203" };

describe("counting days", () => {
  test("an event of three days counts on each, inside the range only", () => {
    const days = countSpans([span("2027-09-30", "2027-10-02", { has_fireworks: 1 })], "2027-10-01", "2027-10-31");
    expect([...days.keys()]).toEqual(["2027-10-01", "2027-10-02"]);
    expect(days.get("2027-10-02")).toMatchObject({ total: 1, fireworks: 1, confirmed: 0, uncertain: 0 });
  });

  test("cancelled events and events with only a month light no day", () => {
    const spans = [span("2027-10-09", "2027-10-09", { state: "cancelled" }), span(null)];
    expect(countSpans(spans, "2027-10-01", "2027-10-31").size).toBe(0);
  });

  test("states and Platinum are counted apart", () => {
    const spans = [
      span("2027-10-09", "2027-10-09", { state: "confirmed" }),
      span("2027-10-09", "2027-10-09", { state: "uncertain", is_platinum: 1 }),
    ];
    expect(countSpans(spans, "2027-10-09", "2027-10-09").get("2027-10-09")).toMatchObject({
      total: 2,
      confirmed: 1,
      uncertain: 1,
      platinum: 1,
    });
  });
});

describe("the points of an address", () => {
  test("points are rounded, and a broken list counts as none", () => {
    expect(pointsOf("34.64912,134.99321;35.01,135.77")).toEqual([
      { lat: 34.65, lon: 134.99 },
      { lat: 35.01, lon: 135.77 },
    ]);
    expect(pointsOf("")).toEqual([]);
    expect(pointsOf("34.65,134.99;x")).toEqual([]);
    expect(pointsOf("1,1;2,2;3,3;4,4")).toEqual([]);
    expect(pointsOf("99,134.99")).toEqual([]);
  });
});

describe("the area shown", () => {
  test("near counts what is inside the radius, and Platinum anywhere", () => {
    expect(inScope(span("2027-10-09"), near(25))).toBe(true);
    expect(inScope(span("2027-10-09", undefined, TAKAYAMA), near(25))).toBe(false);
    expect(inScope(span("2027-10-09", undefined, { ...TAKAYAMA, is_platinum: 1 }), near(25))).toBe(true);
    expect(inScope(span("2027-10-09", undefined, { lat: null, lon: null }), near(300))).toBe(false);
  });

  test("a city with wards includes them, a ward stands alone, an unknown code is nothing", () => {
    const rows = [
      row("28100", "神戸市", "Kobe"),
      row("28101", "神戸市東灘区", "Higashinada-ku, Kobe", "28100"),
      row("28108", "神戸市垂水区", "Tarumi-ku, Kobe", "28100"),
      row("28203", "明石市", "Akashi"),
    ];
    expect(areaOf(rows, "28100")).toMatchObject({
      codes: new Set(["28100", "28101", "28108"]),
      name_ja: "神戸市",
      name_en: "Kobe",
    });
    expect(areaOf(rows, "28108")).toMatchObject({ codes: new Set(["28108"]), name_ja: "神戸市垂水区" });
    expect(areaOf(rows, "28203")).toMatchObject({ codes: new Set(["28203"]), name_en: "Akashi" });
    expect(areaOf(rows, "28")).toMatchObject({
      name_ja: "兵庫県",
      codes: new Set(["28100", "28101", "28108", "28203"]),
    });
    expect(areaOf(rows, "28000")).toBeNull();
    expect(areaOf(rows, "13")).toBeNull();
    expect(areaOf(rows, "28999")).toBeNull();
  });
});

describe("months", () => {
  test("months are added over the end of a year", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(monthBounds("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });

  test("a month counts what happens in it, with month-only events and without cancelled ones", () => {
    const spans = [
      span("2027-01-29", "2027-02-07"),
      span(null),
      span("2027-10-09", "2027-10-09", { state: "cancelled" }),
    ];
    const totals = countYear(spans, "2027").map((entry) => entry.total);
    expect(totals).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0]);
  });

  test("the range goes from this month to the last month with data", () => {
    expect(calendarRange([span("2027-08-29"), span(null)], "2026-12-25")).toEqual({
      first: "2026-12",
      last: "2027-10",
    });
    expect(calendarRange([], "2026-12-25")).toEqual({ first: "2026-12", last: "2026-12" });
  });

  test("the calendar opens on this month, or the next one with events when nothing is left", () => {
    expect(openingMonth([span("2027-10-09"), span("2027-10-20")], "2027-10-10")).toBe("2027-10");
    expect(openingMonth([span("2027-10-09"), span("2027-12-02")], "2027-10-10")).toBe("2027-12");
    expect(openingMonth([span("2027-09-30", "2027-10-12")], "2027-10-10")).toBe("2027-10");
    expect(openingMonth([span("2027-10-12", "2027-10-12", { state: "cancelled" })], "2027-08-10")).toBe("2027-08");
    expect(openingMonth([span(null)], "2027-08-10")).toBe("2027-10");
  });
});

describe("the chosen day", () => {
  const spans = [span("2027-10-02"), span("2027-10-09", "2027-10-11"), span("2027-11-03")];
  const days = countSpans(spans, "2027-10-01", "2027-10-31");

  test("is today when today has events, else the next day with events in the month", () => {
    expect(defaultDay(days, "2027-10", "2027-10-10")).toBe("2027-10-10");
    expect(defaultDay(days, "2027-10", "2027-10-03")).toBe("2027-10-09");
    expect(defaultDay(days, "2027-10", "2027-08-01")).toBe("2027-10-02");
    expect(defaultDay(days, "2027-10", "2027-10-12")).toBeNull();
  });

  test("has a previous and a next day with events, across months and never before the range", () => {
    expect(neighbours(spans, "2027-10-10", "2027-10-01")).toEqual({ previous: "2027-10-09", next: "2027-10-11" });
    expect(neighbours(spans, "2027-10-20", "2027-10-01")).toEqual({ previous: "2027-10-11", next: "2027-11-03" });
    expect(neighbours(spans, "2027-10-02", "2027-10-01")).toEqual({ previous: null, next: "2027-10-09" });
    expect(neighbours(spans, "2027-11-03", "2027-11-01")).toEqual({ previous: null, next: null });
  });
});

test("the small lanterns grow with the root of the count and never vanish", () => {
  expect(lanternHeight(154, 154)).toBe(26);
  expect(lanternHeight(44, 154)).toBe(13.9);
  expect(lanternHeight(1, 154)).toBe(3);
  expect(lanternHeight(0, 154)).toBe(0);
});
