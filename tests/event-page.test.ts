import { describe, expect, it } from "vitest";
import { areaCrumbs } from "@/components/event-page/area";
import { isOver, plainWhen, posterParts, posterYear } from "@/components/event-page/dates";
import { directionsUrl, factRows, isUnread, unknownKeys, unknownText } from "@/components/event-page/facts";
import { pageDescription, pageTitle } from "@/components/event-page/meta";
import { pastRows } from "@/components/event-page/past";
import { needsCover, photoText, showsEvent, sourceSet } from "@/components/event-page/photos";
import type { PageDetail } from "@/components/event-page/types";
import { openDatabase } from "@/lib/db";
import { eventDetail } from "@/lib/queries";

const TODAY = "2027-01-01";
const db = openDatabase("db/yoibi.sqlite");

function detail(id: number): PageDetail {
  const found = eventDetail(db, id, TODAY);
  if (!found) throw new Error(`No event ${id}`);
  return found;
}

const SHIOYA = 1212;
const WATATSUMI = 1205;
const HANABI = 1423;
const LUMINARIE = 1045;
const NO_POSITION = 1193;
const NO_READING = 1014;

describe("the title and description", () => {
  it("name the town, the date and how sure it is", () => {
    expect(pageTitle(detail(SHIOYA).event, "ja")).toBe(
      "塩屋 盆踊り 2027（神戸市垂水区）｜8月28日(土)〜29日(日)・例年の見込み",
    );
    expect(pageTitle(detail(LUMINARIE).event, "ja")).toBe(
      "第32回 神戸ルミナリエ 2027（神戸市中央区）｜1月29日(金)〜2月7日(日)・日程確定",
    );
    expect(pageTitle(detail(HANABI).event, "en")).toBe("Minato HANABI 2027 (Chuo-ku, Kobe) | October, day not set");
  });

  it("never let an expected date pass for an announced one", () => {
    expect(pageDescription(detail(SHIOYA).event, "ja", TODAY)).toContain("まだ発表されていません");
    expect(pageDescription(detail(SHIOYA).event, "en", "2027-09-01")).toContain("This date has passed");
  });
});

describe("the dates", () => {
  it("are over the day after the last day, or the month after", () => {
    expect(isOver(detail(SHIOYA).event, "2027-08-29")).toBe(false);
    expect(isOver(detail(SHIOYA).event, "2027-08-30")).toBe(true);
    expect(isOver(detail(HANABI).event, "2027-10-31")).toBe(false);
    expect(isOver(detail(HANABI).event, "2027-11-01")).toBe(true);
  });

  it("are written large with the weekday beside them", () => {
    expect(posterParts(detail(SHIOYA).event, "ja")).toEqual([
      { big: "8.28", small: "(土)" },
      { big: "– 8.29", small: "(日)" },
    ]);
    expect(posterParts(detail(HANABI).event, "en")).toEqual([{ big: "Oct", small: "" }]);
    expect(posterParts({ ...detail(HANABI).event, month: null }, "ja")).toEqual([]);
  });

  it("keep both years when they cross New Year", () => {
    const event = { ...detail(SHIOYA).event, start_date: "2027-12-31", end_date: "2028-01-01" };
    expect(posterYear(event, "ja")).toBe("2027–2028年");
    expect(plainWhen(event, "ja")).toBe("2027年12月31日(金)〜2028年1月1日(土)");
  });
});

describe("the facts", () => {
  it("say when the position is approximate and search instead of giving a pin", () => {
    const { event } = detail(SHIOYA);
    expect(factRows(detail(SHIOYA), "ja")[0]?.notes).toContain("位置はおおよそです。");
    expect(directionsUrl(event)).toMatch(/^https:\/\/www\.google\.com\/maps\/search\//);
    expect(directionsUrl(detail(WATATSUMI).event)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=34.628724,135.054257",
    );
    expect(directionsUrl(detail(NO_POSITION).event)).toBeNull();
  });

  it("take what a source states, in order, and mark Japanese on an English page", () => {
    const facts = [
      { key: "access", value_ja: "駅から徒歩5分", value_en: null, source_ja: "市", source_en: "City" },
      { key: "hours", value_ja: "18時から", value_en: "From 18:00" },
      { key: "secret", value_ja: "?", value_en: "?" },
    ];
    const rows = factRows({ ...detail(SHIOYA), facts }, "en").slice(-2);
    expect(rows).toEqual([
      { key: "hours", label: "Hours", value: "From 18:00", lang: undefined, notes: [] },
      { key: "access", label: "Getting there", value: "駅から徒歩5分", lang: "ja", notes: ["Source: City"] },
    ]);
  });
});

describe("what is not known", () => {
  it("lists only what is really empty", () => {
    const bare = detail(WATATSUMI);
    expect(unknownKeys(bare, TODAY)).toEqual(["announcement", "hours", "content", "stalls", "access", "official"]);
    const known = {
      ...bare,
      facts: [{ key: "stalls", value_ja: "あり", value_en: "Yes" }],
      event: { ...bare.event, official_url: "https://example.org" },
    };
    expect(unknownKeys(known, TODAY)).toEqual(["announcement", "hours", "content", "access"]);
    expect(unknownKeys(bare, "2027-12-01")[0]).toBe("next");
    expect(unknownKeys(detail(NO_POSITION), TODAY)).toContain("position");
    expect(unknownText({ ...bare, event: { ...bare.event, state: "cancelled" } }, "ja", TODAY)).toBeNull();
    expect(unknownText(detail(HANABI), "ja", TODAY)).toMatch(/^日にち、打ち上げ時刻と時間、/);
  });

  it("never asks for the reading of a park or a school", () => {
    const { event } = detail(NO_READING);
    expect(isUnread(event)).toBe(true);
    expect(isUnread(detail(SHIOYA).event)).toBe(false);
    expect(isUnread(detail(WATATSUMI).event)).toBe(false);
    expect(isUnread({ ...event, reading: "てんぽうりんじ" })).toBe(false);
  });
});

describe("the past dates", () => {
  it("are listed once, newest first, with what became of them", () => {
    const base = detail(SHIOYA);
    const past: PageDetail["past"] = [
      { year: 2024, main_day: "2024-08-24", state: "held" },
      { year: 2025, main_day: null, state: "cancelled" },
    ];
    const edition = {
      month: 8,
      alternative_start: null,
      alternative_end: null,
      checked_on: TODAY,
      start_date: "2026-08-22",
      end_date: "2026-08-23",
    };
    const occurrences: PageDetail["occurrences"] = [
      ...base.occurrences,
      { ...edition, year: 2026, state: "confirmed" },
      { ...edition, year: 2023, state: "expected" },
    ];
    expect(pastRows({ ...base, past, occurrences }, "ja").map(({ label, text }) => [label, text])).toEqual([
      ["2026年", "8月22日(土)〜23日(日)"],
      ["2025年", "中止"],
      ["2024年", "8月24日(土)"],
    ]);
  });
});

describe("the photos", () => {
  it("never pass a shrine off as the festival", () => {
    const page = detail(WATATSUMI);
    const [image] = page.images;
    if (!image) throw new Error("No photo");
    expect(photoText(image, page.event, "ja")).toBe("神社の写真：海神社");
    expect(photoText(image, page.event, "en")).toBe("Photo of the shrine: Watatsumi Shrine");
    expect([showsEvent(page), needsCover(page)]).toEqual([false, true]);
    const festival = { ...page, images: [{ ...image, kind: "event" as const }] };
    expect([showsEvent(festival), needsCover(festival)]).toEqual([true, false]);
  });

  it("ask Wikimedia only for sizes below the original", () => {
    const url = "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/800px-X.jpg";
    expect(sourceSet({ url, width: 800 })).toBe(`${url.replace("800px", "500px")} 500w, ${url} 800w`);
    expect(sourceSet({ url: "https://example.org/x.jpg", width: 2000 })).toBeUndefined();
  });
});

describe("the areas", () => {
  it("lead from the prefecture through the city to the ward", () => {
    expect(areaCrumbs(detail(WATATSUMI).event, "ja")).toEqual([
      { label: "兵庫県", href: "/ja/areas/hyogo" },
      { label: "神戸市", href: "/ja/areas/hyogo/kobe" },
      { label: "垂水区", href: "/ja/areas/hyogo/kobe/tarumi" },
    ]);
    const akashi = { prefecture_ja: "兵庫県", prefecture_en: "Hyogo", city_ja: "明石市", city_en: "Akashi" };
    expect(areaCrumbs(akashi, "en").at(-1)).toEqual({ label: "Akashi", href: "/en/areas/hyogo/akashi" });
  });
});
