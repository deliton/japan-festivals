import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { municipalityPoints } from "@/app/_data/towns";
import { findMunicipality } from "@/components/places/municipalities";
import { keep } from "@/components/places/keep";
import { isInJapan, nearParameter } from "@/components/places/store";
import { filters } from "@/lib/request";
import municipalities from "../data/municipalities.json";

const points = municipalityPoints(readFileSync("data/geo/towns.csv", "utf8"), municipalities);
const named = (lang: "ja" | "en") => points.map(({ lat, lon, [lang]: name }) => ({ name, lat, lon }));

describe("the municipalities to choose from", () => {
  it("hold wards and whole cities with the middle of their towns", () => {
    const csv = [
      "city_code,city_ja,city_romaji,town_ja,town_romaji,koaza_ja,lat,lon",
      "11111,甲市東区,,一,,,35,135",
      "11111,甲市東区,,二,,,35.1,135.2",
      "11112,甲市西区,,三,,,35.6,135.6",
    ].join("\n");
    const names = { prefecture_ja: "県", prefecture_en: "Ken" };
    const cities = [
      { code: "11110", parent: null, name_ja: "甲市", name_en: "Ko", ...names },
      { code: "11111", parent: "11110", name_ja: "甲市東区", name_en: "Higashi-ku, Ko", ...names },
      { code: "11200", parent: null, name_ja: "乙市", name_en: "Otsu", ...names },
    ];
    expect(municipalityPoints(csv, cities)).toEqual([
      { ja: "県甲市", en: "Ko, Ken", lat: 35.05, lon: 135.1 },
      { ja: "県甲市東区", en: "Higashi-ku, Ko, Ken", lat: 35.05, lon: 135.1 },
    ]);
  });

  it("include places without a festival yet, all in Japan", () => {
    expect(points.map(({ ja }) => ja)).toEqual(
      expect.arrayContaining(["兵庫県明石市", "兵庫県神戸市", "兵庫県神戸市北区", "兵庫県神戸市西区"]),
    );
    expect(points.every(isInJapan)).toBe(true);
  });

  it("are found by a part of the name, and doubt is told from absence", () => {
    expect(findMunicipality(named("ja"), "明石")).toMatchObject({ name: "兵庫県明石市" });
    expect(findMunicipality(named("ja"), "神戸市")).toMatchObject({ name: "兵庫県神戸市" });
    expect(findMunicipality(named("en"), "kobe")).toMatchObject({ name: "Kobe, Hyogo" });
    expect(findMunicipality(named("ja"), "兵庫県")).toBe("unclear");
    expect(findMunicipality(named("ja"), "函館市")).toBe("uncovered");
    expect(findMunicipality([], "明石市")).toBe("unclear");
  });
});

function isAccepted(near: string): boolean {
  try {
    return filters(new URLSearchParams({ near })).near?.places.length === 1;
  } catch {
    return false;
  }
}

describe("the positions sent to the site", () => {
  const paris = { name: "", lat: 48.86, lon: 2.35 };
  const akashi = { name: "", lat: 34.649, lon: 135.001 };

  it("are rounded and never lie outside Japan", () => {
    expect(nearParameter([paris, akashi, null])).toBe("34.65,135.00");
    expect(nearParameter([paris])).toBe("");
  });

  it.each([
    [20, 122, true],
    [46.5, 154, true],
    [19.99, 135, false],
    [46.51, 135, false],
    [35, 121.99, false],
    [35, 154.01, false],
  ])("follow the limits of the API at %s, %s", (lat, lon, inside) => {
    expect([isInJapan({ lat, lon }), isAccepted(`${lat},${lon}`)]).toEqual([inside, inside]);
  });
});

const blocked = (): Storage => {
  throw new Error("blocked");
};

describe("the memory of the browser", () => {
  beforeEach(() => vi.stubGlobal("window", new EventTarget()));

  it("tells listeners, and keeps a value when storage is blocked", () => {
    const kept = keep(blocked, "key", (raw) => raw);
    const heard = vi.fn<() => void>();
    const leave = kept.subscribe(heard);
    kept.write("a", "a");
    expect(kept.read()).toBe("a");
    leave();
    kept.write(null, null);
    expect(kept.read()).toBeNull();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
