import { expect, it } from "vitest";
import { closedTo, delayOf } from "./robots-rules";

const PAGES = [
  "/ja",
  "/en/list",
  "/ja/map",
  "/en/calendar",
  "/ja/calendar/2027-08",
  "/ja/areas/hyogo/kobe",
  "/en/areas/kyoto/this-week",
  "/ja/events/%E7%A5%9E%E6%88%B8",
  "/ja/report",
  "/llms.txt",
  "/sitemap/ja-1.xml",
  "/ja/opengraph-image/home",
];

const COMBINATIONS = [
  "/ja/calendar?tier=gold",
  "/ja/calendar/2032-07?city=28100&day=2032-07-01",
  "/en/list?prefecture=27&page=3",
  "/en/list/count?q=a",
  "/ja/map?city=28100&period=all",
  "/en/report?event=1045&photo=2",
  "/ja/photos/send?event=1045",
  "/en/organisers?event=1045",
];

const openTo = (name: string, addresses: readonly string[]) => addresses.filter((address) => !closedTo(name)(address));

it.each(["Googlebot", "bingbot", "Claude-SearchBot", "OAI-SearchBot", "PerplexityBot"])(
  "gives %s every page and none of the combinations of filters",
  (name) => {
    expect(openTo(name, PAGES)).toEqual(PAGES);
    expect(openTo(name, [...COMBINATIONS, "/api/v1/events", "/data/open.sqlite.gz"])).toEqual([]);
  },
);

it.each(["ChatGPT-User", "Claude-User", "Perplexity-User"])("lets %s open what a person asked for", (name) => {
  expect(openTo(name, [...PAGES, ...COMBINATIONS])).toEqual([...PAGES, ...COMBINATIONS]);
  expect(openTo(name, ["/api/v1/events", "/data/open.sqlite.gz"])).toEqual([]);
});

it("gives the crawlers that train models the festivals of a prefecture as one text, not page by page", () => {
  for (const name of ["ClaudeBot", "GPTBot"]) {
    expect(delayOf(name)).toBe(5);
    expect(openTo(name, PAGES)).toEqual(PAGES.filter((page) => !page.includes("/events/")));
    expect(openTo(name, ["/ja/map/points?period=all", ...COMBINATIONS])).toEqual([]);
    expect(openTo(name, ["/ja/areas/hyogo/festivals.txt"])).toHaveLength(1);
  }
  expect(delayOf("Claude-SearchBot")).toBeUndefined();
  expect(openTo("Googlebot", ["/ja/map/points?period=all"])).toHaveLength(1);
});

it("sends AhrefsBot away", () => {
  expect(openTo("AhrefsBot", PAGES)).toEqual([]);
});
