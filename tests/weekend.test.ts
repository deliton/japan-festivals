import { describe, expect, it } from "vitest";
import { sitePages } from "@/app/_data/site-pages";
import { weekendIn } from "@/app/_data/weekend";
import { nearestText, weekendText } from "@/components/weekend/copy";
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
    const { now, events, later } = weekendIn("28", "2027-08-26");
    expect(events.map(({ name_ja }) => name_ja)).toContain("塩屋 盆踊り");
    expect(events.every(({ start_date, end_date }) => must(start_date) <= now.to && must(end_date) >= now.from)).toBe(
      true,
    );
    expect(later).toEqual([]);
    const text = weekendText("兵庫県", now, events, "ja");
    expect(text).toContain("2027年8月28日(土)〜8月29日(日)、兵庫県の祭り・花火の掲載は");
    expect(text).toContain("例年からの見込みが");
    expect(weekendText("Hyogo", now, events, "en")).toMatch(/expected from other years, not announced/);
  });

  it("says that nothing is listed and what comes next", () => {
    const { now, events, later } = weekendIn("28", "2027-03-10");
    expect(events).toEqual([]);
    expect(weekendText("兵庫県", now, events, "ja")).toBe(
      "2027年3月13日(土)〜3月14日(日)、兵庫県の祭り・花火の掲載はありません。まだ載っていない祭りがあるかもしれません。",
    );
    expect(nearestText(must(later[0]), "ja")).toMatch(/^この先でいちばん近いのは、2027年.+（.+・.+）です。$/);
  });

  it("is in the sitemap where there is enough to show", () => {
    const paths = sitePages().map(({ paths: { ja } }) => ja);
    expect(paths).toEqual(expect.arrayContaining(["/ja/this-weekend", "/ja/areas/hyogo/this-weekend"]));
    expect(paths).not.toContain("/ja/areas/hyogo/kobe/this-weekend");
    expect(paths).not.toContain("/ja/areas/osaka/this-weekend");
  });
});
