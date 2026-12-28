import { describe, expect, test } from "vitest";
import { calendarMonth, openMonths } from "@/app/_data/calendar";
import { areaOf, chosenScope, pointsOf } from "@/app/_data/calendar-scope";
import { everySpan } from "@/app/_data/days";
import { countList } from "@/app/_data/list";
import {
  addMonths,
  calendarRange,
  countSpans,
  countYear,
  defaultDay,
  inScope,
  monthBounds,
  monthsWithEvents,
  neighbours,
  openingMonth,
  rowsToShow,
  type Scope,
  type Span,
} from "@/app/_data/spans";
import { listHref } from "@/components/calendar/links";
import { lanternHeight } from "@/components/calendar/year-bar";
import { readAddress } from "@/components/list/address";

const span = (start: string | null, end = start, rest: Partial<Span> = {}): Span => ({
  start_date: start,
  end_date: end,
  year: 2027,
  month: 10,
  state: start ? "expected" : "month_only",
  has_fireworks: 0,
  tier: 0,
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

  test("states are counted apart, and the day keeps its highest rank", () => {
    const spans = [
      span("2027-10-09", "2027-10-09", { state: "confirmed" }),
      span("2027-10-09", "2027-10-09", { state: "uncertain", tier: 2 }),
      span("2027-10-09", "2027-10-09", { tier: 1 }),
    ];
    expect(countSpans(spans, "2027-10-09", "2027-10-09").get("2027-10-09")).toMatchObject({
      total: 3,
      confirmed: 1,
      uncertain: 1,
      tier: 2,
    });
  });
});

describe("the ornament of a day", () => {
  test("an event of more than half a month does not decorate its days", () => {
    const month = span("2027-07-01", "2027-07-31", { tier: 3 });
    const half = span("2027-07-01", "2027-07-15", { tier: 2 });
    const days = countSpans([month, half], "2027-07-01", "2027-07-31");
    expect(days.get("2027-07-15")).toMatchObject({ total: 2, tier: 2 });
    expect(days.get("2027-07-16")).toMatchObject({ total: 1, tier: 0 });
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
  test("near counts what is inside the radius, and gold anywhere", () => {
    expect(inScope(span("2027-10-09"), near(25))).toBe(true);
    expect(inScope(span("2027-10-09", undefined, TAKAYAMA), near(25))).toBe(false);
    expect(inScope(span("2027-10-09", undefined, { ...TAKAYAMA, tier: 3 }), near(25))).toBe(true);
    expect(inScope(span("2027-10-09", undefined, { ...TAKAYAMA, tier: 2 }), near(25))).toBe(false);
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

  test("the range goes from the first to the last month with data, and always holds this month", () => {
    expect(calendarRange([span("2026-09-30", "2026-10-02")], "2026-12-25")).toEqual({
      first: "2026-09",
      last: "2026-12",
    });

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

describe("months that are over", () => {
  const AFTER = "2027-12-05";

  test("still open when they have data, and the sitemap names only months that open", () => {
    const months = monthsWithEvents(everySpan(), AFTER);
    expect(months).toEqual(expect.arrayContaining(["2027-01", "2027-10"]));
    expect(months).not.toContain("2027-03");
    expect(months.every(openMonths(AFTER))).toBe(true);
    expect(["2026-12", "2028-01", "2027-13"].some(openMonths(AFTER))).toBe(false);
  });

  test("open on their first day with events", () => {
    const { chosen } = calendarMonth("2027-08", { scope: { kind: "all" } }, {}, AFTER);
    expect(chosen?.date.slice(0, 7)).toBe("2027-08");
    expect(chosen?.total).toBeGreaterThan(0);
  });
});

describe("the rows of a day", () => {
  const rows = [{ km: 300 }, { km: 2 }, { km: 5 }, { km: null }, { km: 24 }];

  test("near a place, gold from far away is always shown and never counted as more", () => {
    expect(rowsToShow(rows, near(25), 2)).toEqual({
      shown: [{ km: 300 }, { km: 2 }, { km: 5 }, { km: null }],
      rest: 1,
    });
    expect(rowsToShow(rows, { kind: "all" }, 2)).toEqual({ shown: rows.slice(0, 2), rest: 3 });
    expect(rowsToShow([], near(25), 2)).toEqual({ shown: [], rest: 0 });
  });

  test.each([
    { near: "34.65,135.15" },
    { near: "34.65,135.15", radius_km: "3" },
    { city: "28106" },
    { tier: "bronze" },
    { city: "28106", tier: "gold" },
    {},
  ])("the list opens with the shown and the remaining events for %j", (params) => {
    const chosen = chosenScope(params);
    const day = "2027-10-10";
    const shown = chosen && calendarMonth("2027-10", chosen, { ...params, day }, "2026-12-25").chosen;
    const dates = [["from", day] as const, ["to", day] as const, ["undated", "0"] as const];
    const { searchParams } = new URL(listHref("ja", chosen?.query ?? [], dates), "http://x");
    expect(searchParams.get("radius_km")).toBe("near" in params ? (params.radius_km ?? "25") : null);
    const { address } = readAddress(Object.fromEntries(searchParams), "2026-12-25");
    expect(countList(address, "2026-12-25")).toBe((shown?.events.length ?? 0) + (shown?.rest ?? 0));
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

  test("in a month that is over is its first day with events", () => {
    expect(defaultDay(days, "2027-10", "2027-11-01")).toBe("2027-10-02");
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
