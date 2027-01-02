import { describe, expect, it } from "vitest";
import { hasCountdown, nextWhen, shortWhen, soonText } from "@/components/event/when";
import type { State } from "@/lib/types";

const TODAY = "2027-10-06";

const dated = (start_date: string, end_date: string, state: State = "confirmed") => ({
  start_date,
  end_date,
  state,
  month: 10,
  year: 2027,
});

describe("the countdown of a card", () => {
  it("counts the days in Japan", () => {
    expect(soonText(dated("2027-10-05", "2027-10-06"), "en", TODAY)).toBe("On now");
    expect(soonText(dated("2027-10-07", "2027-10-07"), "ja", TODAY)).toBe("明日");
    expect(soonText(dated("2027-10-10", "2027-10-10"), "en", TODAY)).toBe("This weekend");
    expect(soonText(dated("2027-10-16", "2027-10-16"), "ja", TODAY)).toBe("10日後");
    expect(soonText(dated("2027-10-04", "2027-10-05"), "en", TODAY)).toBeNull();
  });

  it("keeps the doubt of an expected date on its day", () => {
    expect(soonText(dated(TODAY, TODAY, "expected"), "ja", TODAY)).toBe("例年なら今日");
    expect(soonText(dated(TODAY, TODAY, "expected"), "en", TODAY)).toBe("Usually today");
  });

  it.each(["cancelled", "uncertain", "month_only"] as const)("says nothing for %s", (state) => {
    for (const day of [TODAY, "2027-10-14"]) {
      expect(soonText(dated(day, day, state), "en", TODAY)).toBeNull();
      expect(hasCountdown(dated(day, day, state))).toBe(false);
    }
  });
});

describe("the date of a card", () => {
  it("leaves out the year only for dates still to come", () => {
    expect(shortWhen(dated("2027-10-09", "2027-10-10"), "ja", TODAY)).toBe("10月9日(土)〜10月10日(日)");
    expect(shortWhen(dated("2027-10-02", "2027-10-06"), "en", TODAY)).toBe("Sat, Oct 2 – Wed, Oct 6");
    expect(shortWhen(dated("2027-10-05", "2027-10-05"), "ja", TODAY)).toBe("2027年10月5日(火)");
    expect(shortWhen(dated("2027-10-05", "2027-10-05"), "ja", "2027-10-05")).toBe("10月5日(火)");
  });

  it("says until when once a festival has begun", () => {
    const run = dated("2027-09-25", "2027-10-11");
    expect(nextWhen(run, "ja", "2027-10-06")).toBe("10月11日(月)まで");
    expect(nextWhen(run, "en", "2027-10-06")).toBe("Until Mon, Oct 11");
    expect(nextWhen({ ...run, state: "uncertain" }, "ja", "2027-10-06")).toBe("10月11日(月)ごろまで");
    expect(nextWhen({ ...run, state: "uncertain" }, "en", "2027-10-06")).toBe("Until around Mon, Oct 11");
    expect(nextWhen(run, "ja", "2027-09-25")).toBe("9月25日(土)〜10月11日(月)");
    expect(nextWhen(run, "ja", "2027-10-12")).toBe(shortWhen(run, "ja", "2027-10-12"));
  });
});
