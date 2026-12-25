import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { areas } from "@/lib/areas";
import { listCredits, listSources } from "@/lib/credits";
import { countDays } from "@/lib/days";
import { must } from "@/lib/must";
import { countEvents, listEvents } from "@/lib/queries";
import { suggest } from "@/lib/suggest";
import { severalYears } from "./versions";
import { SAMPLE } from "./expectations";

const db = openDatabase(SAMPLE);

describe("days", () => {
  it("counts an event on each of its days and leaves cancelled ones out", () => {
    const { days, undated } = countDays(db, { from: "2027-08-14", to: "2027-08-15" });
    const total = (date: string) => countEvents(db, { from: date, to: date, undated: false });
    expect(days.map((day) => [day.date, day.total])).toEqual([
      ["2027-08-14", total("2027-08-14")],
      ["2027-08-15", total("2027-08-15")],
    ]);
    expect(undated).toEqual([{ month: "2027-08", total: 1 }]);
  });

  it("stays inside the asked range", () => {
    expect(countDays(db, { from: "2027-02-01", to: "2027-02-02" }).days.map((day) => day.date)).toEqual([
      "2027-02-01",
      "2027-02-02",
    ]);
  });
});

describe("areas", () => {
  const { prefectures } = areas(db, 2027);
  const hyogo = must(prefectures.find((prefecture) => prefecture.code === "28"));
  const city = (code: string) => must(hyogo.municipalities.find((item) => item.code === code));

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
    expect(suggest(db, "ルミナリエ", "2028-01-01").events.map((event) => event.name_ja)).toEqual([
      "第32回 神戸ルミナリエ",
    ]);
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
    expect(listCredits(db, { ids: [must(items[0]).id] }, 10).total).toBe(1);
    expect(listCredits(db, { ids: [] }, 10).total).toBe(0);
  });

  it("lists the sources with their terms", () => {
    expect(listSources(db)).toMatchObject([{ id: "kobe-city", events: 26, terms: "CC-BY-4.0" }]);
  });
});
