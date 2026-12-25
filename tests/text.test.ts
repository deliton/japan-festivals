import { describe, expect, it } from "vitest";
import { addDays, isDate, rangeText, todayInJapan } from "@/lib/dates";
import { openDatabase } from "@/lib/db";
import { eventDetail, listEvents } from "@/lib/queries";
import { structuredData } from "@/lib/structured";
import { eventName, ruleText, warningText, whenText } from "@/lib/text";

const db = openDatabase("db/yoibi.sqlite");
const detail = (query: string) => eventDetail(db, listEvents(db, { query }).items[0]!.id, "2027-01-01")!;

describe("text", () => {
  it("writes the expected state as the design brief does", () => {
    const { event, rule } = detail("塩屋 盆踊り");
    expect(whenText(event, "ja")).toBe("2027年8月28日(土)〜8月29日(日)");
    expect(whenText(event, "en")).toBe("Sat, Aug 28 – Sun, Aug 29, 2027");
    expect(warningText(event, rule, "ja")).toBe("主催者の発表はまだありません。例年は8月の第4土曜とその翌日です。出かける前に公式情報を確認してください。");
    expect(warningText(event, rule, "en")).toContain("the fourth Saturday of August and the day after");
    expect(eventName(detail("海神社 盆踊り").event, "en")).toBe("Watatsumi Shrine Bon Dance");
  });

  it("never shows a day for a month-only event", () => {
    const { event, rule } = detail("みなとHANABI");
    expect(whenText(event, "ja")).toBe("2027年10月");
    expect(warningText(event, rule, "en")).toBe("Expected in October. The day is not known yet.");
    expect(whenText({ ...event, month: null }, "en")).toBe("Date unknown");
  });

  it("has a sentence for every rule in the database", () => {
    for (const { id } of listEvents(db, {}, 1000).items) {
      const { rule } = eventDetail(db, id, "2027-01-01")!;
      if (!rule || ["none", "month_only"].includes(rule.kind)) continue;
      for (const lang of ["ja", "en"] as const) expect(ruleText(rule, lang), `${id} ${rule.kind}`).toMatch(/^\S.*[^ ]$/);
    }
  });

  it("offers event data to search engines only for announced dates", () => {
    expect(structuredData(detail("塩屋 盆踊り"), "ja")).toEqual([]);
    expect(structuredData(detail("神戸ルミナリエ"), "en")).toMatchObject([{ startDate: "2027-01-29", endDate: "2027-02-07", name: "32nd Kobe Luminarie" }]);
  });
});

describe("dates", () => {
  it("uses the day in Japan", () => {
    expect(todayInJapan(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect([isDate("2027-02-29"), isDate("2028-02-29"), isDate("2027-1-1")]).toEqual([false, true, false]);
    expect(rangeText("2027-12-31", "2028-01-03", "ja")).toBe("2027年12月31日(金)〜2028年1月3日(月)");
  });
});
