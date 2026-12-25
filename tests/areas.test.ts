import { describe, expect, it } from "vitest";
import { buildAreas, type Municipality, parentCode, slugOf } from "@/app/_data/area-tree";
import { dataYear, eventsIn } from "@/app/_data/area-events";
import { busiestPrefectures, findArea, nearbyAreas, prefectureCounts } from "@/app/_data/areas";
import { PREFECTURES } from "@/app/_data/prefectures";
import { sitePages } from "@/app/_data/site-pages";
import { photoCredits, usedSources } from "@/app/_data/sources";
import { busiestMonth, planYear } from "@/components/areas/year";

const row = (code: string, name_ja: string, name_en: string, events = 1): Municipality => ({
  code,
  name_ja,
  name_en,
  events,
  located: 0,
  lat: null,
  lon: null,
});
const osaka = { code: "27", name_ja: "大阪府", name_en: "Osaka" };

describe("the area tree", () => {
  it("knows the 47 prefectures in order", () => {
    expect(PREFECTURES.map(({ code }) => Number(code))).toEqual(Array.from({ length: 47 }, (_, index) => index + 1));
    expect(new Set(PREFECTURES.map(({ name_en }) => name_en)).size).toBe(47);
    expect(PREFECTURES.every(({ name_ja }) => /[都道府県]$/.test(name_ja))).toBe(true);
  });

  it.each([
    ["Akashi", "akashi"],
    ["Tarumi-ku", "tarumi"],
    ["Taishi-cho", "taishi"],
    ["Chihayaakasaka-mura", "chihayaakasaka"],
    ["Ōtsu-shi", "otsu"],
    ["Higashi Osaka", "higashi-osaka"],
  ])("turns %s into %s", (name, slug) => {
    expect(slugOf(name)).toBe(slug);
  });

  it.each([
    ["28108", "28100"],
    ["27128", "27100"],
    ["27141", "27140"],
    ["27140", null],
    ["28203", null],
    ["13104", null],
    ["40133", "40130"],
  ])("finds the city of %s", (code, city) => {
    expect(parentCode(code)).toBe(city);
  });
});

describe("cities and their wards", () => {
  it("groups wards under their city and keeps addresses unique", () => {
    const areas = buildAreas(osaka, [
      row("27127", "大阪市北区", "Kita-ku, Osaka", 3),
      row("27146", "堺市北区", "Kita-ku, Sakai", 2),
      row("27301", "太子町", "Taishi-cho"),
      row("27399", "大志町", "Taishi-cho"),
      row("28203", "明石市", "Akashi"),
    ]);
    expect(areas.map(({ path, events, name_ja }) => [path, events, name_ja])).toEqual([
      ["/areas/osaka/osaka", 3, "大阪市"],
      ["/areas/osaka/sakai", 2, "堺市"],
      ["/areas/osaka/taishi", 1, "太子町"],
      ["/areas/osaka/taishi-27399", 1, "大志町"],
    ]);
    expect(areas[0]?.wards).toMatchObject([{ path: "/areas/osaka/osaka/kita", name_ja: "北区", name_en: "Kita-ku" }]);
  });

  it("uses the city's own row when there is one", () => {
    const [city] = buildAreas(osaka, [
      row("27100", "大阪市", "Osaka", 2),
      row("27127", "大阪市北区", "Kita-ku, Osaka", 3),
    ]);
    expect(city).toMatchObject({ code: "27100", events: 5, codes: ["27100", "27127"] });
    expect(city?.wards).toHaveLength(1);
  });
});

describe("areas in the open data", () => {
  it("counts the same events in the city, its wards and the prefecture", () => {
    const kobe = findArea({ prefecture: "hyogo", city: "kobe" })?.city;
    expect(kobe?.wards.reduce((sum, ward) => sum + ward.events, 0)).toBe(kobe?.events);
    expect(busiestPrefectures(1)).toMatchObject([{ name_en: "Hyogo", events: kobe?.events }]);
    expect(prefectureCounts()).toHaveLength(47);
  });

  it("knows an area without events and rejects unknown ones", () => {
    expect(findArea({ prefecture: "hyogo", city: "akashi" })?.city.events).toBe(0);
    expect(findArea({ prefecture: "hyogo", city: "nowhere" })).toBeNull();
    expect(findArea({ prefecture: "hyogo", city: "kobe", ward: "nowhere" })).toBeNull();
    expect(eventsIn("")).toEqual([]);
  });

  it("offers only covered neighbours, not the area itself", () => {
    const found = findArea({ prefecture: "hyogo", city: "kobe", ward: "tarumi" });
    const nearby = found ? nearbyAreas(found) : [];
    expect(nearby.length).toBeGreaterThan(0);
    expect(nearby.every(({ events, code }) => events > 0 && code !== "28108")).toBe(true);
  });
});

describe("the year of an area", () => {
  it("puts an event that has only a month in that month", () => {
    const events = eventsIn("28110");
    expect(planYear(events).months[9]?.map(({ state }) => state)).toContain("month_only");
    expect(planYear(events.map((event) => ({ ...event, start_date: null, month: null }))).unknown).toHaveLength(
      events.length,
    );
  });

  it("names a busiest month only when there is one", () => {
    expect(busiestMonth([0, 3, 1])).toEqual({ month: 2, events: 3 });
    expect(busiestMonth([3, 3])).toBeNull();
    expect(busiestMonth([])).toBeNull();
  });

  it("turns to the next year in October", () => {
    expect(dataYear("2026-12-25")).toBe(2027);
    expect(dataYear("2028-01-01")).toBe(2027);
  });
});

it("lists only addresses with something on them in the sitemap", () => {
  const paths = sitePages().map(({ path }) => path);
  expect(new Set(paths).size).toBe(paths.length);
  expect(paths).toEqual(
    expect.arrayContaining(["/areas/hyogo/kobe/tarumi", "/calendar/2027-02", "/calendar/2027-10", "/events/1212"]),
  );
  expect(paths).not.toContain("/areas/hyogo/akashi");
  expect(paths).not.toContain("/areas/osaka");
  expect(paths).not.toContain("/calendar/2027-03");
});

it("credits every source and photo", () => {
  expect(usedSources()).toMatchObject([{ id: "kobe-city", site: "https://www.city.kobe.lg.jp/", terms: "CC-BY-4.0" }]);
  expect(photoCredits().every(({ author, licence, events }) => author && licence && events.length > 0)).toBe(true);
});
