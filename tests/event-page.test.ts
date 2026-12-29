import { describe, expect, it } from "vitest";
import { plainWhen, posterParts, posterYear } from "@/components/event-page/dates";
import { reasons } from "@/components/event-page/date-basis";
import { directionsUrl, factRows, isUnread, unknownKeys, unknownText } from "@/components/event-page/facts";
import { pageDescription, pageTitle } from "@/components/event-page/meta";
import { pastRows } from "@/components/event-page/past";
import { needsCover, photoText, showsEvent, sourceSet } from "@/components/event-page/photos";
import { thumb } from "@/components/event/thumb";
import type { EventDetail } from "@/lib/types";
import { openDatabase } from "@/lib/db";
import { isOver } from "@/lib/edition";
import { eventDetail } from "@/lib/queries";
import { SAMPLE } from "./expectations";

const TODAY = "2027-01-01";
const db = openDatabase(SAMPLE);

function detail(id: number): EventDetail {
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
      "塩屋 盆踊り（神戸市垂水区）｜例年の見込み 2027年8月28日(土)〜8月29日(日)",
    );
    expect(pageTitle(detail(LUMINARIE).event, "ja")).toBe(
      "第32回 神戸ルミナリエ（神戸市中央区）｜日程確定 2027年1月29日(金)〜2月7日(日)",
    );
    expect(pageTitle(detail(HANABI).event, "en")).toBe("Minato HANABI (Chuo-ku, Kobe) | Day not set: October 2027");
  });
});

describe("the title and description in unusual cases", () => {
  it("tell shrines of one name apart by their town", () => {
    const shrine = {
      name_ja: "恵比須神社",
      place_ja: "恵比須神社",
      title_ja: null,
      name_en: null,
      title_en: null,
      place_en: null,
    };
    const event = { ...detail(SHIOYA).event, ...shrine, address_ja: null, town_ja: "林二丁目", town_en: "Hayashi 2" };
    expect(pageTitle(event, "ja")).toContain("恵比須神社の祭り（神戸市垂水区林二丁目）｜");
    expect(pageTitle(event, "en")).toContain("Festival at 恵比須神社 (Hayashi 2, Tarumi-ku, Kobe) | ");
    expect(pageDescription({ event, texts: [] }, "ja", TODAY)).toContain(
      "恵比須神社の祭り。兵庫県神戸市垂水区林二丁目。",
    );
  });

  it("give only the state when nothing is known of the date", () => {
    const event = {
      ...detail(SHIOYA).event,
      state: "uncertain" as const,
      start_date: null,
      end_date: null,
      month: null,
    };
    expect(pageTitle(event, "ja")).toBe("塩屋 盆踊り（神戸市垂水区）｜日程未確認");
    expect(pageTitle(event, "en")).toMatch(/ \| Date not confirmed$/);
  });

  it("never let an expected date pass for an announced one", () => {
    expect(pageDescription(detail(SHIOYA), "ja", TODAY)).toContain("まだ発表されていません");
    expect(pageDescription(detail(SHIOYA), "en", "2027-09-01")).toContain("This date has passed");
  });
});

describe("what a search for one festival finds in the description", () => {
  const shioya = { ...detail(SHIOYA).event, reading: "しおやぼんおどり", name_en: "Shioya Bon Dance" };
  const text = { lang: "ja", history_subject: null, origin: "own", history: null } as const;
  const source = { source_name: null, source_url: null, source_revision: null, licence: "own", licence_url: null };

  it("has the prefecture, the reading and the Japanese name", () => {
    expect(pageDescription({ event: shioya, texts: [] }, "ja", TODAY)).toMatch(
      /^塩屋 盆踊り（しおやぼんおどり）。兵庫県神戸市垂水区/,
    );
    const english = pageDescription({ event: shioya, texts: [] }, "en", TODAY);
    expect(english).toMatch(/^Shioya Bon Dance \(塩屋 盆踊り\), /);
    expect(english).toContain("Tarumi-ku, Kobe, Hyogo, Japan. ");
    const kyoto = { ...shioya, city_en: "Nakagyo-ku, Kyoto", prefecture_en: "Kyoto" };
    expect(pageDescription({ event: kyoto, texts: [] }, "en", TODAY)).toContain("Nakagyo-ku, Kyoto, Japan. ");
  });

  it("ends with the first sentence of our own text, unless it is long or copied", () => {
    const about = "海辺で踊ります。屋台も並びます。";
    const written = (change: object) =>
      pageDescription({ event: shioya, texts: [{ ...text, ...source, about, ...change }] }, "ja", TODAY);
    expect(written({})).toMatch(/公式情報を確認してください。海辺で踊ります。$/);
    expect(written({ origin: "copied" })).not.toContain("海辺");
    expect(written({ about: `${"長".repeat(90)}。` })).not.toContain("長長");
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
    const inTown = { ...detail(SHIOYA), event: { ...event, address_ja: null, town_ja: "林二丁目" } };
    expect(factRows(inTown, "ja")[0]?.value).toContain("（神戸市垂水区林二丁目）");
    expect(directionsUrl(event)).toMatch(/^https:\/\/www\.google\.com\/maps\/search\//);
    expect(directionsUrl(detail(WATATSUMI).event)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=34.628724,135.054257",
    );
    expect(directionsUrl(detail(NO_POSITION).event)).toBeNull();
  });

  it("take what a source states, in order, and mark Japanese on an English page", () => {
    const city = { source_ja: "市", source_en: "City" };
    const facts = [
      { key: "access", value_ja: "駅から徒歩5分", value_en: null, ...city },
      { key: "hours", value_ja: "18時から", value_en: "From 18:00", ...city },
      { key: "secret", value_ja: "?", value_en: "?", ...city },
    ];
    const rows = factRows({ ...detail(SHIOYA), facts }, "en").slice(-2);
    expect(rows).toEqual([
      { key: "hours", label: "Hours", value: "From 18:00", lang: undefined, notes: ["Source: City"] },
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
      facts: [{ key: "stalls", value_ja: "あり", value_en: "Yes", source_ja: "市", source_en: "City" }],
      event: { ...bare.event, official_url: "https://example.org" },
    };
    expect(unknownKeys(known, TODAY)).toEqual(["announcement", "hours", "content", "access"]);
    expect(unknownKeys(bare, "2027-12-01")[0]).toBe("next");
    expect(unknownKeys(detail(NO_POSITION), TODAY)).toContain("position");
    expect(unknownText({ ...bare, event: { ...bare.event, state: "cancelled" } }, "ja", TODAY)).toBeNull();
    expect(unknownText(detail(HANABI), "ja", TODAY)).toMatch(
      /^日にち、打ち上げ時刻、打ち上げの長さ、打ち上げ数、打ち上げ場所、観覧場所、/,
    );
  });

  it("names only the missing half of a pair", () => {
    const value = { value_ja: "約30分", value_en: "About 30 minutes", source_ja: "市", source_en: "City" };
    const facts = [
      { key: "launch_length", ...value },
      { key: "launch_site", ...value },
    ];
    expect(unknownText({ ...detail(HANABI), facts }, "en", TODAY)).toBe(
      "The day, launch time, number of shells, viewing areas, paid seats, what happens in rain, access, official site",
    );
  });

  it("never asks for the reading of a park or a school", () => {
    const { event } = detail(NO_READING);
    expect(isUnread(event)).toBe(true);
    expect(isUnread(detail(SHIOYA).event)).toBe(false);
    expect(isUnread(detail(WATATSUMI).event)).toBe(false);
    expect(isUnread({ ...event, reading: "てんぽうりんじ" })).toBe(false);
  });
});

const labels = (page: EventDetail) => reasons(page, "en").map(({ label }) => label);

describe("where the date comes from", () => {
  it("is the rule only while nobody has announced the date", () => {
    const expected = detail(SHIOYA);
    expect(labels(expected)).toContain("Applied to 2027");
    const announced = labels({ ...expected, event: { ...expected.event, state: "confirmed" } });
    expect(announced).toContain("Rule");
    expect(announced).toContain("Date");
    expect(announced).not.toContain("Applied to 2027");
  });
});

describe("the past dates", () => {
  it("are listed once, newest first, with what became of them", () => {
    const base = detail(SHIOYA);
    const past: EventDetail["past"] = [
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
    const occurrences: EventDetail["occurrences"] = [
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

  it("offer our own copy in its two sizes", () => {
    const url = "/photos/27/271270001-1280.webp";
    expect(sourceSet({ url, width: 1280 })).toBe(`/photos/27/271270001-640.webp 640w, ${url} 1280w`);
    expect(sourceSet({ url, width: 600 })).toBeUndefined();
    expect([thumb(url, 330), thumb(url, 960)]).toEqual(["/photos/27/271270001-640.webp", url]);
    const small = "/photos/40/401300001-640.webp";
    expect([sourceSet({ url: small, width: 640 }), thumb(small, 330), thumb(small, 960)]).toEqual([
      undefined,
      small,
      small,
    ]);
  });
});
