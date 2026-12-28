import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { reasons } from "@/components/event-page/date-basis";
import { DaysList } from "@/components/event-page/days-list";
import { factRows } from "@/components/event-page/facts";
import { pageDescription, pageTitle } from "@/components/event-page/meta";
import { pastRows } from "@/components/event-page/past";
import { openDatabase } from "@/lib/db";
import { daysAhead, editionDays } from "@/lib/edition";
import { eventDetail } from "@/lib/queries";
import { structuredData } from "@/lib/structured";
import type { EventDetail, Occurrence, State } from "@/lib/types";
import { SAMPLE } from "./expectations";

const TODAY = "2027-09-20";
const SHIOYA = 1212;
const db = openDatabase(SAMPLE);

function day(start: string, end = start, state: State = "confirmed"): Occurrence {
  const month = Number(start.slice(5, 7));
  const checked = { alternative_start: null, alternative_end: null, checked_on: "2026-12-25" };
  return { year: Number(start.slice(0, 4)), start_date: start, end_date: end, month, state, ...checked };
}

const month = (year: number, number: number): Occurrence => ({
  ...day(`${year}-${String(number).padStart(2, "0")}-01`, undefined, "month_only"),
  start_date: null,
  end_date: null,
});

function page(shown: Occurrence, occurrences: Occurrence[]): EventDetail {
  const base = eventDetail(db, SHIOYA, TODAY);
  if (!base) throw new Error("No festival");
  return { ...base, event: { ...base.event, ...shown }, occurrences, past: [] };
}

const RITE = day("2027-09-15");
const PROCESSION = day("2027-09-23");
const LANTERNS = day("2027-09-25", "2027-09-26");
const autumn = page(PROCESSION, [day("2026-09-25", "2026-09-26"), RITE, PROCESSION, LANTERNS]);
const starts = (days: Occurrence[]) => days.map(({ start_date }) => start_date);
const list = (days: Occurrence[], lang: "ja" | "en") =>
  renderToStaticMarkup(createElement(DaysList, { days, lang, built: TODAY }));
const rows = (markup: string) =>
  markup
    .split("<li")
    .slice(1)
    .map((row) =>
      row
        .replace(/<[^>]*>|^[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    );

describe("the days of an edition", () => {
  it("are all those of its year, in order", () => {
    expect(starts(editionDays({ ...autumn, occurrences: autumn.occurrences.toReversed() }))).toEqual([
      "2027-09-15",
      "2027-09-23",
      "2027-09-25",
    ]);
    expect(starts(daysAhead(autumn, TODAY))).toEqual(["2027-09-23", "2027-09-25"]);
  });

  it("go on over New Year while they follow each other closely", () => {
    const winter = [day("2026-12-20"), day("2026-12-27"), day("2027-01-03"), day("2027-01-10"), month(2027, 12)];
    expect(editionDays(page(day("2026-12-27"), winter))).toHaveLength(4);
    expect(editionDays(page(day("2027-01-03"), winter))).toHaveLength(5);
    const yearly = [day("2026-12-31"), day("2027-12-31")];
    expect(starts(editionDays(page(day("2026-12-31"), yearly)))).toEqual(["2026-12-31"]);
  });

  it("are plain objects, which a client component can take", () => {
    const [first] = editionDays(eventDetail(db, SHIOYA, TODAY) ?? autumn);
    expect(Object.getPrototypeOf(first)).toBe(Object.prototype);
  });
});

describe("the list of days on the page", () => {
  it("shows each day with its state, and which one is next", () => {
    expect(rows(list(editionDays(autumn), "ja"))).toEqual([
      "9月15日(水) 終了 日程確定",
      "9月23日(木) 次回 日程確定",
      "9月25日(土)〜26日(日) 日程確定",
    ]);
  });

  it("never passes one state for another", () => {
    const mixed = [day("2027-09-20"), day("2027-10-02", undefined, "expected"), month(2027, 11)];
    expect(rows(list(mixed, "en"))).toEqual([
      "Mon, Sep 20 On now Date confirmed",
      "Sat, Oct 2 Expected date",
      "November Day not set",
    ]);
  });

  it("strikes a cancelled day out and goes to the following one", () => {
    const markup = list([day("2027-09-23", undefined, "cancelled"), LANTERNS], "en");
    expect(markup).toMatch(/<s [^>]*>Thu, Sep 23<\/s>/);
    expect(rows(markup)).toEqual(["Thu, Sep 23 Cancelled", "Sat, Sep 25 – Sun, Sep 26 Next Date confirmed"]);
  });
});

describe("the rest of the page of a festival with several days", () => {
  it("does not take the rule of one day for all of them", () => {
    expect(factRows(autumn, "ja").map(({ key }) => key)).not.toContain("days");
    expect(factRows(page(RITE, [RITE]), "ja").map(({ key }) => key)).toContain("days");
    expect(reasons(autumn, "ja").find(({ key }) => key === "date")?.value).toBe(
      "9月15日(水)、9月23日(木)、9月25日(土)〜26日(日)",
    );
  });

  it("keeps the earlier years apart, and no day twice", () => {
    expect(pastRows(autumn, "ja").map(({ text }) => text)).toEqual(["9月25日(金)〜26日(土)"]);
    const winter = [day("2026-12-27"), day("2027-01-03")];
    expect(pastRows(page(day("2027-01-03"), winter), "ja")).toEqual([]);
  });
});

describe("what search engines read of several days", () => {
  const ahead = daysAhead(autumn, TODAY);

  it("names the next day in the title and the coming days in the description", () => {
    expect(pageTitle(autumn.event, "ja", ahead)).toMatch(/｜日程確定 2027年9月23日\(木\) ほか$/);
    expect(pageTitle(autumn.event, "en", ahead)).toMatch(/Date confirmed: Thu, Sep 23, 2027 and other days$/);
    expect(pageDescription(autumn.event, "ja", TODAY, ahead)).toContain(
      "。2027年9月23日(木)、9月25日(土)〜26日(日)。日付は発表されています。",
    );
    expect(pageDescription(autumn.event, "en", TODAY, ahead)).toContain(
      ". Thu, Sep 23, 2027; Sat, Sep 25 – Sun, Sep 26. These dates have been announced.",
    );
  });

  it("says which days are less certain, and that there are more than it names", () => {
    const unsure = [PROCESSION, day("2027-10-02", undefined, "uncertain")];
    expect(pageDescription(autumn.event, "ja", TODAY, unsure)).toContain("、10月2日(土)ごろ（日程未確認）。");
    const many = [23, 24, 25, 26, 27].map((date) => day(`2027-09-${date}`));
    expect(pageDescription(autumn.event, "ja", TODAY, many)).toContain("、9月26日(日) ほか。");
  });

  it("gives an event for each announced day and for no other", () => {
    const days = [RITE, PROCESSION, day("2027-10-02", undefined, "expected")];
    expect(structuredData(page(PROCESSION, days), "ja", "")).toMatchObject([
      { startDate: "2027-09-15", endDate: "2027-09-15" },
      { startDate: "2027-09-23", endDate: "2027-09-23" },
    ]);
  });
});
