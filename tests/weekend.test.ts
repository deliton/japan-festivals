import { describe, expect, it } from "vitest";
import { sitePages } from "@/app/_data/site-pages";
import { isForSearch, weekendOn } from "@/app/_data/weekend";
import { coverageText } from "@/components/areas/copy";
import { monthsText, nearestText, weekendText } from "@/components/weekend/copy";
import { weekendsAt } from "@/components/weekend/days";
import { must } from "@/lib/must";

const daysOn = (today: string) => {
  const { from, to } = weekendsAt(today).now;
  return [from, to];
};

describe("this weekend", () => {
  it.each([
    ["2026-12-25", "2026-12-26", "2026-12-27"],
    ["2026-12-26", "2026-12-26", "2026-12-27"],
    ["2026-12-27", "2026-12-27", "2026-12-27"],
    ["2026-12-28", "2027-01-01", "2027-01-03"],
    ["2027-10-08", "2027-10-09", "2027-10-11"],
    ["2027-10-11", "2027-10-11", "2027-10-11"],
    ["2027-10-12", "2027-10-16", "2027-10-17"],
  ])("on %s goes from %s to %s, holidays beside it included", (today, from, to) => {
    expect(daysOn(today)).toEqual([from, to]);
  });

  it("knows the weekend after it and the day this one took over", () => {
    expect(weekendsAt("2027-10-08").next).toEqual({ from: "2027-10-16", to: "2027-10-17" });
    expect(weekendsAt("2027-10-08").since).toBe("2027-10-04");
    expect(weekendsAt("2027-10-11").since).toBe("2027-10-04");
    expect(weekendsAt("2027-10-12").since).toBe("2027-10-12");
  });
});

describe("the page of a weekend", () => {
  it("lists what is on with the state of each date in words", () => {
    const { now, events, nearest } = weekendOn("28", "2027-08-26");
    expect(events.map(({ name_ja }) => name_ja)).toContain("塩屋 盆踊り");
    expect(events.every((event) => must(event.start_date) <= now.to && must(event.end_date) >= now.from)).toBe(true);
    expect(nearest).toEqual([]);
    expect(weekendText("兵庫県", now, events, "ja")).toBe(
      `2027年8月28日(土)〜8月29日(日)、兵庫県の祭り・花火の掲載は${events.length}件です。例年からの見込みが${events.length}件です。`,
    );
    expect(weekendText("Hyogo", now, events, "en")).toMatch(/: \d+ expected from other years, not announced\.$/);
  });

  it("counts a cancelled festival as cancelled", () => {
    const { now, events } = weekendOn("28", "2027-08-26");
    const cancelled = events.slice(0, 1).map((event) => ({ ...event, state: "cancelled" as const }));
    expect(weekendText("兵庫県", now, cancelled, "ja")).toMatch(/掲載は1件です。中止が1件です。$/);
  });

  it("says that nothing is listed and what comes next, starting today", () => {
    const { now, events, nearest, following, later, next } = weekendOn("28", "2027-03-10");
    expect(events).toEqual([]);
    expect(weekendText("兵庫県", now, events, "ja")).toBe(
      "2027年3月13日(土)〜3月14日(日)、兵庫県の祭り・花火の掲載はありません。まだ載っていない祭りがあるかもしれません。",
    );
    expect(nearestText(nearest, "ja")).toMatch(/^この先でいちばん近いのは、2027年.+（.+・.+）です。$/);
    expect(following.every(({ start_date }) => must(start_date) <= next.to)).toBe(true);
    expect(later.every(({ end_date }) => must(end_date) > next.to)).toBe(true);
  });

  it("does not jump over a festival between today and an empty weekend", () => {
    const { before, events, nearest, now } = weekendOn("28", "2027-07-13");
    expect([now.from, now.to, events.length]).toEqual(["2027-07-17", "2027-07-19", 0]);
    expect(before.map(({ name_ja }) => name_ja)).toEqual(["駒林神社 夏祭り"]);
    expect(nearest.map(({ name_ja }) => name_ja)).toEqual(["駒林神社 夏祭り"]);
  });
});

describe("around the page of a weekend", () => {
  it("names both months of a weekend between two", () => {
    expect(monthsText({ from: "2027-07-31", to: "2027-08-01" }, "ja")).toBe("2027年7月か2027年8月");
    expect(monthsText({ from: "2027-07-24", to: "2027-07-25" }, "en")).toBe("July 2027");
  });

  it("counts prefectures as prefectures and towns as towns", () => {
    const areas = ["兵庫県", "大阪府", "京都府"].map((name_ja) => ({ name_ja, name_en: name_ja }));
    expect(coverageText(areas, "prefecture", 1200, "ja")).toBe("いまは3都道府県の1,200件を掲載しています。");
    expect(coverageText(areas, "city", 1200, "ja")).toBe("いまは3市区町村の1,200件を掲載しています。");
    expect(coverageText(areas, "prefecture", 1200, "en")).toBe("So far we list 1,200 events in 3 of 47 prefectures.");
    expect(coverageText(areas, "city", 1200, "en")).toBe("So far we list 1,200 events in 3 cities and towns.");
  });

  it("is in the sitemap where there is enough to show", () => {
    const paths = sitePages().map(({ paths: { ja } }) => ja);
    expect(paths).toEqual(expect.arrayContaining(["/ja/this-weekend", "/ja/areas/hyogo/this-weekend"]));
    expect(paths).not.toContain("/ja/areas/hyogo/kobe/this-weekend");
    expect(paths).not.toContain("/ja/areas/osaka/this-weekend");
    expect([149, 150].map((events) => isForSearch({ code: "28100", events }))).toEqual([false, true]);
    expect([0, 1].map((events) => isForSearch({ code: "28", events }))).toEqual([false, true]);
  });
});
