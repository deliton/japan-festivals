import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { mapEvents } from "@/lib/map";
import { countEvents, eventDetail, listEvents } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import { matchExpression } from "@/lib/search";
import { ruleText, warningText, whenText } from "@/lib/text";

const FILE = "private/db/yoibi.sqlite";

describe.skipIf(!existsSync(FILE))("the full edition", () => {
  const db = existsSync(FILE) ? openDatabase(FILE) : openDatabase("db/yoibi.sqlite");
  const named = (query: string) => listEvents(db, { query }).items;

  it.each([
    ["三社神社", "三社神社 秋祭り"],
    ["わたつみ", "海神社 秋祭り"],
    ["watatsumi", "海神社 秋祭り"],
  ])("finds %s", (query, name) => {
    expect(named(query).map((event) => event.name_ja)).toContain(name);
  });

  it("agrees with a plain substring scan of the names", () => {
    for (const word of ["祭", "盆", "だんじり", "秋祭り", "春日神社", "花火"]) {
      const scan = db.prepare("SELECT id FROM event WHERE name_ja LIKE '%' || ? || '%'").all(word).map((row) => row.id);
      const index = db.prepare("SELECT rowid AS id FROM event_search WHERE event_search MATCH ?");
      const hits = index.all(`name : (${matchExpression(word)})`).map((row) => row.id);
      expect(scan.length, word).toBeGreaterThan(0);
      expect(hits, word).toEqual(expect.arrayContaining(scan));
    }
  });

  it("counts the Sports Day weekend like the study", () => {
    const day = (date: string) => countEvents(db, { from: date, to: date, undated: false });
    expect([9, 10, 11, 12, 20].map((date) => day(`2027-10-${String(date).padStart(2, "0")}`))).toEqual([40, 53, 23, 2, 0]);
    expect(day("2027-03-09")).toBe(1);
    expect(listEvents(db, {}, 1000).items).toHaveLength(437);
  });

  it("folds the crowded weekend", () => {
    const { items, folded, total } = rankEvents(db, { from: "2027-10-09", to: "2027-10-09", undated: false }, { today: "2027-10-05", sort: "best", fold: true, limit: 100 });
    expect(total).toBe(40);
    expect(items.length + folded.reduce((sum, day) => sum + day.total, 0)).toBe(40);
    const [day] = folded;
    expect(day!.total).toBeGreaterThan(20);
    expect(items.filter((event) => event.scale === "neighbourhood" && event.start_date === day!.date)).toHaveLength(3);
    expect(items.some((event) => event.id === day!.after)).toBe(true);
  });

  it("finds what is near and what is on the map", () => {
    const near = rankEvents(db, { near: { places: [{ lat: 34.649, lon: 134.993 }], radiusKm: 5 } }, { today: "2027-01-01", sort: "distance", limit: 1000 });
    expect(near.total).toBeGreaterThan(50);
    const { clusters, pins } = mapEvents(db, { west: 122, south: 24, east: 154, north: 46 }, 5, {});
    expect(clusters.reduce((sum, cluster) => sum + cluster.total, 0) + pins.length).toBe(423);
  });

  it("gives the rule, the past dates, the sources and the texts of one event", () => {
    const detail = eventDetail(db, named("三社神社")[0]!.id, "2027-01-01")!;
    expect(detail.occurrences).toMatchObject([{ start_date: "2027-10-09", end_date: "2027-10-10", state: "expected" }]);
    expect(detail.rule).toMatchObject({ kind: "weekend_of_nth_sunday", month: 10, nth: 2 });
    expect(detail.past.map((item) => item.main_day)).toEqual(["2026-10-11", "2023-10-08", "2016-10-09", "2015-10-11"]);
    expect(detail.sources).toHaveLength(4);
    expect(whenText(detail.event, "ja")).toBe("2027年10月9日(土)〜10月10日(日)");
    expect(warningText(detail.event, detail.rule, "ja")).toBe(
      "主催者の発表はまだありません。例年は10月の第2日曜とその前日です。出かける前に公式情報を確認してください。",
    );
    expect(whenText(eventDetail(db, named("前開下大歳神社")[0]!.id, "2027-01-01")!.event, "en")).toBe("Date unknown");
  });

  it("shows the next date of an event with two dates", () => {
    const [event] = named("春節祭");
    expect(eventDetail(db, event!.id, "2027-02-01")?.event.start_date).toBe("2027-02-07");
    expect(eventDetail(db, event!.id, "2027-02-10")?.event.start_date).toBe("2027-02-11");
  });

  it("has a sentence for every rule", () => {
    for (const { id } of listEvents(db, {}, 1000).items) {
      const { rule } = eventDetail(db, id, "2027-01-01")!;
      if (!rule || ["none", "month_only"].includes(rule.kind)) continue;
      for (const lang of ["ja", "en"] as const) expect(ruleText(rule, lang), `${id} ${rule.kind}`).toMatch(/^\S.*[^ ]$/);
    }
  });
});
