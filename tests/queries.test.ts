import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { must } from "@/lib/must";
import { countEvents, eventAt, eventDetail, indexableEvents, isIndexable, listEvents } from "@/lib/queries";
import { tokens } from "@/lib/search";
import { expectFound, expectSearchLikeScan, SAMPLE } from "./expectations";
import { severalYears } from "./versions";

const db = openDatabase(SAMPLE);
const named = (query: string) => listEvents(db, { query }).items;
const day = (date: string) => countEvents(db, { from: date, to: date, undated: false });
const undatedNames = (from: string, to: string) =>
  listEvents(db, { from, to, states: ["month_only"] }).items.map((event) => event.name_ja);

describe("search", () => {
  it("splits text like the build script", () => {
    const cases = JSON.parse(readFileSync("data/search-cases.json", "utf8")) as { text: string; tokens: string[] }[];
    for (const item of cases) expect(tokens(item.text)).toEqual(item.tokens);
  });

  it.each([
    ["ルミナリエ", "第32回 神戸ルミナリエ"],
    ["るみなりえ", "第32回 神戸ルミナリエ"],
    ["わたつみ", "海神社 盆踊り"],
    ["watatsumi", "海神社 盆踊り"],
    ["垂水 塩屋", "塩屋 盆踊り"],
  ])("finds %s", (query, name) => {
    expectFound(db, query, name);
  });

  it("agrees with a plain substring scan of the names", () => {
    expectSearchLikeScan(db, ["祭", "盆", "だんじり", "夏祭り", "春日神社"]);
  });

  it("does not break on odd input", () => {
    for (const query of ['"', "' OR 1=1 --", "* NEAR(", "()", "😀"]) expect(() => named(query)).not.toThrow();
    expect(named("()")).toEqual([]);
  });
});

describe("dates", () => {
  it("counts the events of a day", () => {
    expect([27, 28, 29, 30].map((date) => day(`2027-08-${date}`))).toEqual([0, 3, 3, 0]);
    expect(day("2027-10-11")).toBe(1);
  });

  it("returns month-only events for their month and never for another", () => {
    expect(undatedNames("2027-10-20", "2027-10-21")).toEqual(["みなとHANABI"]);
    expect(undatedNames("2027-11-01", "2027-11-30")).toEqual([]);
  });

  it("pages without gaps or repeats", () => {
    const seen: number[] = [];
    let offset: number | null = 0;
    while (offset !== null) {
      const page = listEvents(db, {}, 7, offset);
      seen.push(...page.items.map((event) => event.occurrence_id));
      offset = page.next;
    }
    expect(new Set(seen).size).toBe(26);
    expect(seen.length).toBe(26);
  });
});

describe("detail", () => {
  it("gives the rule, the past dates and the sources", () => {
    const [event] = named("蓮池盆おどり大会");
    const detail = must(eventDetail(db, must(event).id, "2027-01-01"));
    expect(detail.occurrences).toMatchObject([{ start_date: "2027-08-29", end_date: "2027-08-29", state: "expected" }]);
    expect(detail.rule).toMatchObject({ kind: "nth_weekday", month: 8, nth: -1 });
    expect(detail.past).toHaveLength(1);
    expect(detail.sources).toMatchObject([{ terms: "CC-BY-4.0" }]);
    expect(detail.texts).toEqual([]);
    expect(eventDetail(db, 1, "2027-01-01")).toBeNull();
  });

  it("shows the next year of a festival, or the latest when all are over", () => {
    const years = severalYears();
    const { id } = must(named("蓮池盆おどり大会")[0]);
    const shown = (today: string) => must(eventDetail(years, id, today)).event.year;
    expect([shown("2027-01-01"), shown("2027-08-29"), shown("2027-08-30"), shown("2029-01-01")]).toEqual([
      2027, 2027, 2028, 2028,
    ]);
  });

  it("gives each image its kind, author and licence, and none where there is none", () => {
    const [shrine] = must(eventDetail(db, must(named("海神社 盆踊り")[0]).id, "2027-01-01")).images;
    expect(shrine).toMatchObject({
      kind: "place",
      author: "Saigen Jiro",
      licence: "CC0",
      source_name: "Wikimedia Commons",
    });
    expect(must(shrine).page_url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    expect(must(eventDetail(db, must(named("塩屋 盆踊り")[0]).id, "2027-01-01")).images).toEqual([]);
  });
});

it("finds a festival by its number and by every address it ever had", () => {
  const { id } = must(named("塩屋 盆踊り")[0]);
  const known = [`${id}`, "塩屋-盆踊り-神戸市垂水区", "塩屋-盆踊り-tarumi-kobe", "塩屋音頭の夕べ-神戸市垂水区"];
  expect(known.map((address) => eventAt(db, encodeURIComponent(address)))).toEqual(known.map(() => id));
  expect(eventAt(db, "%E3%81")).toBeNull();
  expect(eventAt(db, "塩屋")).toBeNull();
});

it("offers search engines every festival with a day or a month, and says the same on its page", () => {
  const { items } = listEvents(db, {}, 1000);
  const dated = items.filter(({ start_date, month }) => start_date !== null || month !== null);
  const slugs = new Set(indexableEvents(db).map((event) => event.slug_ja));
  expect(dated.filter(({ slug_ja }) => !slugs.has(slug_ja))).toEqual([]);
  const onPage = items.filter(({ id }) => isIndexable(must(eventDetail(db, id, "2027-01-01"))));
  expect(onPage.map(({ slug_ja }) => slug_ja).toSorted()).toEqual([...slugs].toSorted());
  expect(isIndexable({ occurrences: [] })).toBe(false);
});
