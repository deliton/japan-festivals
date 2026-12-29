import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { addDays, isDate, rangeText, todayInJapan } from "@/lib/dates";
import { must } from "@/lib/must";
import { eventDetail, listEvents } from "@/lib/queries";
import { festivalPageData, siteData, structuredData } from "@/lib/structured";
import { eventName, ruleText, warningText, whenText } from "@/lib/text";
import { expectRuleSentences, SAMPLE } from "./expectations";

const db = openDatabase(SAMPLE);
const detail = (query: string) => must(eventDetail(db, must(listEvents(db, { query }).items[0]).id, "2027-01-01"));

describe("text", () => {
  it("writes the expected state as the design brief does", () => {
    const { event, rule } = detail("塩屋 盆踊り");
    expect(whenText(event, "ja")).toBe("2027年8月28日(土)〜8月29日(日)");
    expect(whenText(event, "en")).toBe("Sat, Aug 28 – Sun, Aug 29, 2027");
    expect(warningText(event, rule, "ja")).toBe(
      "主催者の発表はまだありません。例年は8月の第4土曜とその翌日です。出かける前に公式情報を確認してください。",
    );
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
    expectRuleSentences(
      db,
      listEvents(db, {}, 100_000).items.map((event) => event.id),
    );
  });
});

describe("the data for search engines", () => {
  const luminarie = detail("神戸ルミナリエ");

  it("gives an event only for the announced date that the page shows", () => {
    expect(structuredData(detail("塩屋 盆踊り"), "ja", "")).toEqual([]);
    expect(structuredData({ ...luminarie, event: { ...luminarie.event, state: "expected" } }, "ja", "")).toEqual([]);
    expect(structuredData(luminarie, "en", "Lights.")).toMatchObject([
      {
        startDate: "2027-01-29",
        endDate: "2027-02-07",
        eventStatus: "https://schema.org/EventScheduled",
        name: "32nd Kobe Luminarie",
        description: "Lights.",
        location: { address: { addressRegion: "Hyogo", addressLocality: "Chuo-ku, Kobe" } },
      },
    ]);
    const cancelled = { ...luminarie, event: { ...luminarie.event, state: "cancelled" as const } };
    expect(structuredData(cancelled, "ja", "")).toMatchObject([{ eventStatus: "https://schema.org/EventCancelled" }]);
  });

  const at = (position_precision: "venue" | "town", town_en: string | null) =>
    structuredData({ ...luminarie, event: { ...luminarie.event, position_precision, town_en } }, "en", "")[0];

  it("gives coordinates only for an exact position and a street only where one is known", () => {
    expect(at("venue", "Kanocho")).toMatchObject({ location: { geo: {}, address: { streetAddress: "Kanocho" } } });
    expect(at("town", null)).not.toHaveProperty("location.geo");
    expect(at("town", null)).not.toHaveProperty("location.address.streetAddress");
  });

  it("never gives the photo of a place as the photo of the festival", () => {
    const [photo] = detail("海神社 盆踊り").images;
    const images = [must(photo), { ...must(photo), kind: "event" as const, url: "https://example.org/lights.jpg" }];
    expect(structuredData({ ...luminarie, images: [must(photo)] }, "ja", "")[0]).not.toHaveProperty("image");
    expect(structuredData({ ...luminarie, images }, "ja", "")[0]).toMatchObject({
      image: ["https://example.org/lights.jpg"],
    });
  });
});

describe("the data of every festival page", () => {
  it("names the festival and its place on every page, and a day only where one is announced", () => {
    const shioya = detail("塩屋 盆踊り");
    const event = { ...shioya.event, reading: "しおやぼんおどり", name_en: "Shioya Bon Dance" };
    const data = festivalPageData({ ...shioya, event }, "en", "A dance.");
    expect(data).toMatchObject({
      "@type": "WebPage",
      name: "Shioya Bon Dance",
      description: "A dance.",
      about: { "@type": "Thing", alternateName: ["塩屋 盆踊り", "しおやぼんおどり"] },
      contentLocation: { address: { addressRegion: "Hyogo", addressLocality: "Tarumi-ku, Kobe" } },
    });
    expect(data).toHaveProperty("dateModified", expect.stringMatching(/^20\d\d-\d\d-\d\d$/));
    expect(JSON.stringify(data)).not.toContain("startDate");
  });
});

it("tells this Yoibi from others of the same name", () => {
  expect(siteData("ja")).toMatchObject({
    "@type": "WebSite",
    url: "http://localhost:3000/",
    name: "よいび 祭りと花火",
    alternateName: ["よいび", "Yoibi, festivals and fireworks in Japan", "Yoibi", "localhost:3000"],
    publisher: {
      "@type": "Organization",
      name: "よいび",
      logo: "http://localhost:3000/app-icon/512.png",
      sameAs: ["https://x.com/yoibiapp"],
    },
  });
  expect(siteData("en")).toMatchObject({ name: "Yoibi, festivals and fireworks in Japan" });
});

describe("the rule of a festival", () => {
  it("never calls a festival of every third year yearly", () => {
    const { event, rule } = detail("塩屋 盆踊り");
    const rare = { ...must(rule), every_years: 3 };
    expect(ruleText(rare, "ja")).toBe("3年に一度、8月の第4土曜とその翌日");
    expect(ruleText({ ...rare, kind: "fixed_date", day: 1, length: 1 }, "ja")).toBe("3年に一度、8月1日");
    expect(ruleText({ ...rare, kind: "fixed_date", day: 1, length: 1 }, "en")).toBe("August 1, every 3 years");
    expect(ruleText({ ...rare, kind: "fixed_date", day: 1, length: 1, every_years: 1 }, "ja")).toBe("毎年8月1日");
    expect(warningText(event, rare, "ja")).toContain("3年に一度、8月の第4土曜とその翌日の開催です。");
    expect(warningText(event, rare, "en")).toContain("the day after, every 3 years.");
  });
});

const span = (first_offset: number | null, length: number, more = {}) => {
  const rule = { ...must(detail("塩屋 盆踊り").rule), first_offset, length, ...more };
  return [ruleText(rule, "ja"), ruleText(rule, "en")];
};

describe("a rule of several days around a weekday", () => {
  const DAY = "the fourth Saturday of August";

  it.each([
    [null, 1, "8月の第4土曜", DAY],
    [null, 2, "8月の第4土曜とその翌日", `${DAY} and the day after`],
    [null, 3, "8月の第4土曜から3日間", `the 3 days from ${DAY}`],
    [-1, 1, "8月の第4土曜の1日前", `the day before ${DAY}`],
    [-1, 2, "8月の第4土曜とその前日", `${DAY} and the day before`],
    [-2, 3, "8月の第4土曜までの3日間", `the 3 days up to ${DAY}`],
    [-1, 3, "8月の第4土曜の1日前から3日間", `the 3 days from the day before ${DAY}`],
    [-3, 2, "8月の第4土曜の3日前から2日間", `the 2 days from 3 days before ${DAY}`],
  ])("reads %s and %s as %s", (first, length, ja, en) => {
    expect(span(first, length)).toEqual([ja, en]);
  });

  it("names the weekday nearest a day", () => {
    const near = { kind: "nearest_sunday", day: 20 };
    expect(span(null, 1, { ...near, weekday: 5 })).toEqual(["8月20日に近い土曜", "the Saturday nearest August 20"]);
    expect(span(null, 1, { ...near, weekday: null })).toEqual(["8月20日に近い日曜", "the Sunday nearest August 20"]);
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
