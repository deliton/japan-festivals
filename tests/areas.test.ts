import { describe, expect, it } from "vitest";
import { buildAreas, type Municipality, slugOf } from "@/app/_data/area-tree";
import { dataYear, eventsIn, onlyInOtherYears } from "@/app/_data/area-events";
import {
  areaSteps,
  coveredCities,
  coveredPrefectures,
  coveredWards,
  findArea,
  nearbyAreas,
  prefectures,
} from "@/app/_data/areas";
import { coveredAreas } from "@/app/_data/list";
import { PREFECTURES } from "@/app/_data/prefectures";
import { sitePages } from "@/app/_data/site-pages";
import { photoCredits, textCredits, usedSources } from "@/app/_data/sources";
import { busiestMonth, planYear } from "@/components/areas/year";

const row = (code: string, name_ja: string, name_en: string, held = 1, parent: string | null = null): Municipality => ({
  code,
  parent,
  name_ja,
  name_en,
  states: { confirmed: held, expected: 0, uncertain: 0, month_only: 0, cancelled: 0 },
  lat: null,
  lon: null,
});
const osaka = { code: "27", name_ja: "大阪府", name_en: "Osaka" };

const stepsTo = (city_code: string, city_parent: string | null) =>
  areaSteps({ prefecture_code: "28", city_code, city_parent }).map(({ name_ja, path }) => [name_ja, path]);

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
});

describe("cities and their wards", () => {
  it("groups wards under their city and keeps addresses unique", () => {
    const areas = buildAreas(osaka, [
      row("27100", "大阪市", "Osaka", 5),
      row("27127", "大阪市北区", "Kita-ku, Osaka", 3, "27100"),
      row("27301", "太子町", "Taishi-cho"),
      row("27399", "大志町", "Taishi-cho"),
    ]);
    expect(areas.map(({ path, events, name_ja }) => [path, events, name_ja])).toEqual([
      ["/areas/osaka/osaka", 5, "大阪市"],
      ["/areas/osaka/taishi", 1, "太子町"],
      ["/areas/osaka/taishi-27399", 1, "大志町"],
    ]);
    expect(areas.map(({ name_en }) => name_en)).toEqual(["Osaka City", "Taishi-cho", "Taishi-cho"]);
    expect(areas[0]?.wards).toMatchObject([
      { path: "/areas/osaka/osaka/kita", name_ja: "北区", name_en: "Kita-ku", events: 3 },
    ]);
  });
});

describe("areas in the open data", () => {
  it("counts the same events in the city, its wards and the prefecture", () => {
    const kobe = findArea({ prefecture: "hyogo", city: "kobe" })?.city;
    expect(kobe?.wards.reduce((sum, ward) => sum + ward.events, 0)).toBe(kobe?.events);
    expect(coveredPrefectures()).toMatchObject([{ name_en: "Hyogo", events: kobe?.events }]);
    expect(prefectures()).toHaveLength(47);
  });

  it("knows an area without events and rejects unknown ones", () => {
    expect(findArea({ prefecture: "hyogo", city: "akashi" })?.city.events).toBe(0);
    expect(findArea({ prefecture: "hyogo", city: "nowhere" })).toBeNull();
    expect(findArea({ prefecture: "hyogo", city: "kobe", ward: "nowhere" })).toBeNull();
  });

  it("reads the counts once and builds only covered pages", () => {
    expect(prefectures()).toBe(prefectures());
    expect(coveredAreas()).toBe(coveredAreas());
    expect(coveredAreas().flatMap(({ cities }) => cities).length).toBe(coveredCities().length + coveredWards().length);
    expect(coveredWards().every(({ path, events }) => events > 0 && path.startsWith("/areas/hyogo/kobe/"))).toBe(true);
  });

  it("leads from the prefecture through the city to the ward", () => {
    expect(stepsTo("28108", "28100")).toEqual([
      ["兵庫県", "/areas/hyogo"],
      ["神戸市", "/areas/hyogo/kobe"],
      ["垂水区", "/areas/hyogo/kobe/tarumi"],
    ]);
    expect(stepsTo("28203", null).at(-1)).toEqual(["明石市", "/areas/hyogo/akashi"]);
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
  const paths = sitePages().map(({ paths: { ja } }) => decodeURIComponent(ja).replace("/ja", ""));
  expect(new Set(paths).size).toBe(paths.length);
  expect(paths).toEqual(
    expect.arrayContaining([
      "/areas/hyogo/kobe/tarumi",
      "/calendar/2027-02",
      "/calendar/2027-10",
      "/events/塩屋-盆踊り-神戸市垂水区",
    ]),
  );
  expect(paths).not.toContain("/areas/hyogo/akashi");
  expect(paths).not.toContain("/areas/osaka");
  expect(paths).not.toContain("/calendar/2027-03");
});

it("shows the photos in pages without losing one", () => {
  const { photos } = photoCredits();
  const single = photos.map((_, index) => photoCredits(index + 1, 1));
  expect(single.map(({ pages }) => pages)).toEqual(photos.map(() => photos.length));
  expect(single.flatMap((found) => found.photos.map(({ id }) => id))).toEqual(photos.map(({ id }) => id));
  expect(photoCredits(photos.length + 1, 1)).toMatchObject({ photos: [], pages: 0 });
});

it("credits every source and photo", () => {
  expect(usedSources()).toMatchObject([{ id: "kobe-city", site: "https://www.city.kobe.lg.jp/", terms: "CC-BY-4.0" }]);
  const { photos, pages } = photoCredits();
  expect(pages).toBe(1);
  expect(photos.every(({ author, licence, events }) => author && licence && events.length > 0)).toBe(true);
});

it("answers an empty page of text credits instead of failing", () => {
  expect(textCredits(9)).toEqual({ texts: [], pages: 0 });
});

it("lists once, with its latest day, a festival that is not held in the year of the page", () => {
  const days = [
    { id: 1, year: 2026 },
    { id: 1, year: 2027 },
    { id: 2, year: 2026 },
    { id: 2, year: 2030 },
  ];
  expect(onlyInOtherYears(days, 2027)).toEqual([{ id: 2, year: 2030 }]);
});
