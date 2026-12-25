import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { must } from "@/lib/must";
import { mapEvents } from "@/lib/map";
import { countEvents, eventDetail, listEvents } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import { warningText, whenText } from "@/lib/text";
import { expectFound, expectRuleSentences, expectSearchLikeScan } from "../expectations";

const HYOGO = { prefecture: "28" };
const FILE = "private/db/yoibi.sqlite";

const db = existsSync(FILE) ? openDatabase(FILE) : openDatabase("db/yoibi.sqlite");
const named = (query: string) => listEvents(db, { query }).items;
const day = (date: string) => countEvents(db, { from: date, to: date, undated: false, ...HYOGO });
const absent = !existsSync(FILE);

describe.skipIf(absent)("search in the full edition", () => {
  it.each([
    ["三社神社", "三社神社 秋祭り"],
    ["わたつみ", "海神社 秋祭り"],
    ["watatsumi", "海神社 秋祭り"],
  ])("finds %s", (query, name) => {
    expectFound(db, query, name);
  });

  it("agrees with a plain substring scan of the names", () => {
    expectSearchLikeScan(db, ["祭", "盆", "だんじり", "秋祭り", "春日神社", "花火"]);
  });

  it("counts the Sports Day weekend like the study", () => {
    expect([9, 10, 11, 12, 20].map((date) => day(`2027-10-${String(date).padStart(2, "0")}`))).toEqual([
      40, 53, 23, 2, 0,
    ]);
    expect(day("2027-03-09")).toBe(1);
    expect(listEvents(db, HYOGO, 1000).items).toHaveLength(437);
  });
});

describe.skipIf(absent)("lists of the full edition", () => {
  it("folds the crowded weekend", () => {
    const { items, folded, total } = rankEvents(
      db,
      { from: "2027-10-09", to: "2027-10-09", undated: false, ...HYOGO },
      { today: "2027-10-05", sort: "best", fold: true, limit: 100 },
    );
    expect(total).toBe(40);
    expect(items.length + folded.reduce((sum, item) => sum + item.total, 0)).toBe(40);
    const crowded = must(folded[0]);
    expect(crowded.total).toBeGreaterThan(20);
    expect(items.filter((event) => event.scale === "neighbourhood" && event.start_date === crowded.date)).toHaveLength(
      3,
    );
    expect(items.some((event) => event.occurrence_id === crowded.after)).toBe(true);
  });

  it("finds what is near and what is on the map", () => {
    const near = rankEvents(
      db,
      { near: { places: [{ lat: 34.649, lon: 134.993 }], radiusKm: 5 } },
      { today: "2027-01-01", sort: "distance", limit: 1000 },
    );
    expect(near.total).toBeGreaterThan(50);
    const { clusters, pins } = mapEvents(db, { west: 122, south: 24, east: 154, north: 46 }, 5, HYOGO);
    expect(clusters.reduce((sum, cluster) => sum + cluster.total, 0) + pins.length).toBe(422);
  });
});

describe.skipIf(absent)("pages of the full edition", () => {
  it("gives the rule, the past dates, the sources and the texts of one event", () => {
    const detail = must(eventDetail(db, must(named("三社神社")[0]).id, "2027-01-01"));
    expect(detail.occurrences).toMatchObject([{ start_date: "2027-10-09", end_date: "2027-10-10", state: "expected" }]);
    expect(detail.rule).toMatchObject({ kind: "weekend_of_nth_sunday", month: 10, nth: 2 });
    expect(detail.past.map((item) => item.main_day)).toEqual(["2026-10-11", "2023-10-08", "2016-10-09", "2015-10-11"]);
    expect(detail.sources).toHaveLength(4);
    expect(whenText(detail.event, "ja")).toBe("2027年10月9日(土)〜10月10日(日)");
    expect(warningText(detail.event, detail.rule, "ja")).toBe(
      "主催者の発表はまだありません。例年は10月の第2日曜とその前日です。出かける前に公式情報を確認してください。",
    );
    expect(whenText(must(eventDetail(db, must(named("前開下大歳神社")[0]).id, "2027-01-01")).event, "en")).toBe(
      "Date unknown",
    );
  });

  it("shows the next date of an event with two dates", () => {
    const [event] = named("春節祭");
    expect(eventDetail(db, must(event).id, "2027-02-01")?.event.start_date).toBe("2027-02-07");
    expect(eventDetail(db, must(event).id, "2027-02-10")?.event.start_date).toBe("2027-02-11");
  });

  it("has a sentence for every rule", () => {
    expectRuleSentences(
      db,
      listEvents(db, {}, 100_000).items.map((event) => event.id),
    );
  });
});
