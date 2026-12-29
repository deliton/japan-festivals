import { describe, expect, it } from "vitest";
import { sitePages } from "@/app/_data/site-pages";
import { isForSearch, soonOn, soonPaths } from "@/app/_data/soon";
import { coverageText, regionText } from "@/components/areas/copy";
import {
  countSentence,
  mainSentences,
  monthsText,
  nearestSentences,
  plainText,
  statesText,
} from "@/components/soon/copy";
import { PERIODS, turnsAt, weekendsAt } from "@/components/soon/days";
import { todayInJapan } from "@/lib/dates";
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

describe("this week", () => {
  it("is the seven days from today, then the seven after", () => {
    expect(turnsAt("week", "2026-12-29")).toEqual({
      now: { from: "2026-12-29", to: "2027-01-04" },
      next: { from: "2027-01-05", to: "2027-01-11" },
      since: "2026-12-29",
    });
  });

  it("names the festival, its days, its venue and how sure they are", () => {
    const { cards, events, before } = soonOn("week", "28", "2027-08-26");
    expect(before).toEqual([]);
    expect(events.map(({ name_ja }) => name_ja)).toContain("塩屋 盆踊り");
    const shioya = cards.filter(({ name_ja }) => name_ja === "塩屋 盆踊り");
    expect(plainText(mainSentences(shioya, "ja"), "ja")).toMatch(
      /^主なものは、8月28日\(土\)〜8月29日\(日\)の「塩屋 盆踊り」（神戸市垂水区・.+、例年の見込み）です。$/,
    );
    expect(plainText(mainSentences(shioya, "en"), "en")).toMatch(
      /^The main ones: 塩屋 盆踊り \(.+, Tarumi-ku, Kobe\), Sat, Aug 28 – Sun, Aug 29, expected date\.$/,
    );
  });

  it("separates several festivals and ends the sentence once", () => {
    const { events } = soonOn("week", "28", "2027-08-26");
    const text = plainText(mainSentences(events.slice(0, 2), "ja"), "ja");
    expect([text.match(/主なものは/g)?.length, text.match(/です。/g)?.length]).toEqual([1, 1]);
    expect(text).toMatch(/）、.+）です。$/);
  });
});

describe("the page of a weekend", () => {
  it("lists what is on with the state of each date in words", () => {
    const { now, events, total, states, nearest } = soonOn("weekend", "28", "2027-08-26");
    expect(events.map(({ name_ja }) => name_ja)).toContain("塩屋 盆踊り");
    expect(events.every((event) => must(event.start_date) <= now.to && must(event.end_date) >= now.from)).toBe(true);
    expect([total, nearest]).toEqual([events.length, []]);
    expect(countSentence("兵庫県", now, total, "ja")).toBe(
      `2027年8月28日(土)〜8月29日(日)、兵庫県の祭り・花火の掲載は${total}件です。`,
    );
    expect(statesText(states, "ja")).toBe(`例年からの見込みが${total}件です。`);
    expect(statesText(states, "en")).toMatch(/: \d+ expected from other years, not announced\.$/);
  });

  it("counts a cancelled festival as cancelled", () => {
    expect(statesText([{ state: "cancelled", events: 1 }], "ja")).toBe("中止が1件です。");
    expect(statesText([], "ja")).toBe("");
  });

  it("says that nothing is listed and what comes next, starting today", () => {
    const { now, events, total, nearest, following, later, next } = soonOn("weekend", "28", "2027-03-10");
    expect(events).toEqual([]);
    expect(countSentence("兵庫県", now, total, "ja")).toBe(
      "2027年3月13日(土)〜3月14日(日)、兵庫県の祭り・花火の掲載はありません。まだ載っていない祭りがあるかもしれません。",
    );
    expect(plainText(nearestSentences(nearest, "ja"), "ja")).toMatch(
      /^この先でいちばん近いのは、2027年.+（.+・.+）です。$/,
    );
    expect(following.every(({ start_date }) => must(start_date) <= next.to)).toBe(true);
    expect(later.every(({ end_date }) => must(end_date) > next.to)).toBe(true);
  });

  it("does not jump over a festival between today and an empty weekend", () => {
    const { before, events, nearest, now } = soonOn("weekend", "28", "2027-07-13");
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
});

describe("the page of a region", () => {
  it("counts the festivals of its prefectures and of no other", () => {
    const [kansai, hyogo, kanto] = ["kansai", "28", "kanto"].map((code) => soonOn("week", code, "2027-08-26").total);
    expect(kansai).toBeGreaterThan(0);
    expect([kansai, kanto]).toEqual([hyogo, 0]);
    expect(isForSearch("kansai", "week", "2027-08-26")).toBe(true);
  });

  it("says which prefectures it means", () => {
    const areas = [
      { name_ja: "京都府", name_en: "Kyoto" },
      { name_ja: "三重県", name_en: "Mie" },
    ];
    expect(regionText(areas, 1200, "ja")).toBe("いまは京都府・三重県の1,200件を掲載しています。");
    expect(regionText(areas, 1200, "en")).toBe("So far we list 1,200 events in Kyoto and Mie.");
  });
});

describe("search engines", () => {
  it("are offered a page only while this turn or the next has something to read", () => {
    const open = ["2027-08-26", "2027-03-10"].map((today) =>
      PERIODS.map((period) => [null, "28", "27"].map((code) => isForSearch(code, period, today))),
    );
    expect(open).toEqual([
      [
        [true, true, false],
        [true, true, false],
      ],
      [
        [false, false, false],
        [false, false, false],
      ],
    ]);
  });

  it("ask more of a city than of a prefecture", () => {
    expect(isForSearch("28", "week", "2027-08-27")).toBe(true);
    expect(isForSearch("28203", "week", "2027-08-27")).toBe(false);
  });

  it("find each page in the sitemap with the day its turn began", () => {
    const today = todayInJapan();
    const listed = sitePages().filter(({ paths: { ja } }) => /\/this-week(end)?$/.test(ja));
    expect(listed.map(({ paths: { ja } }) => ja)).toEqual(
      PERIODS.flatMap((period) => soonPaths(period, today).map((path) => `/ja${path}`)),
    );
    expect(listed.every(({ checked }) => must(checked) <= today)).toBe(true);
  });
});
