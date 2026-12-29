import { expect, it } from "vitest";
import { must } from "../../src/lib/must";
import { get, html } from "./requests";

const dataOf = (page: string, type: string) =>
  Array.from(page.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g), ([, text = ""]) => text).filter(
    (text) => text.includes(`"@type":"${type}"`),
  );

const PLACES = ["", "/areas/kansai", "/areas/hyogo", "/areas/hyogo/kobe"];

it.each([
  ["week", "今週の祭り・花火", "this week"],
  ["weekend", "今週末の祭り・花火", "this weekend"],
])("answers what is on this %s in the first answer of the server", async (period, ja, en) => {
  for (const place of PLACES) {
    const [japanese, english] = await Promise.all(["ja", "en"].map((lang) => html(`/${lang}${place}/this-${period}`)));
    expect(must(japanese)).toMatch(new RegExp(`<h1>.*${ja}</h1><p[^>]*>20\\d\\d年[^<]*、[^<]*の祭り・花火の掲載は`));
    expect(must(english)).toMatch(new RegExp(`<h1>.* ${en}</h1>`));
    expect(must(japanese)).toContain(`<link rel="canonical" href="http://localhost:3000/ja${place}/this-${period}"/>`);
    expect(must(japanese)).toContain(`hrefLang="en" href="http://localhost:3000/en${place}/this-${period}"`);
  }
});

it("gives an AI search robot the whole page, not kept from another day", async () => {
  const answer = await get("/ja/areas/hyogo/this-week", { headers: { "User-Agent": "OAI-SearchBot/1.3" } });
  const page = await answer.text();
  expect([answer.status, answer.headers.get("cache-control")?.includes("no-store")]).toEqual([200, true]);
  expect(page.indexOf("<title>")).toBeLessThan(page.indexOf("</head>"));
});

it("leaves an area with nothing listed out of search engines", async () => {
  expect(await html("/ja/areas/tokyo/this-week")).toContain('content="noindex, follow"');
  expect((await get("/ja/areas/nowhere/this-week")).status).toBe(404);
});

it("is linked from the area and from every page", async () => {
  expect(await html("/ja/areas/hyogo")).toContain('href="/ja/areas/hyogo/this-week"');
  expect(await html("/en/areas/hyogo/kobe")).toContain('href="/en/areas/hyogo/kobe/this-week"');
  expect(await html("/en")).toContain('href="/en/this-week"');
  expect(await html("/ja/about")).toContain('href="/ja/this-week"');
});

it("gives a whole region its own pages, linked from the areas and from its prefectures", async () => {
  const region = await html("/ja/areas/kansai");
  expect(region).toContain("<h1>関西の祭り・花火</h1>");
  expect(region).toContain('href="/ja/areas/kansai/this-weekend"');
  expect(region).toContain('href="/ja/areas/hyogo"');
  expect(await html("/en/areas")).toContain('href="/en/areas/kansai"');
  expect(await html("/en/areas/hyogo")).toContain('href="/en/areas/kansai"');
  expect(await html("/ja/this-week")).toContain('href="/ja/areas/kansai/this-week"');
  expect((await get("/ja/areas/kansai/kobe")).status).toBe(404);
  expect((await get("/ja/areas/kanto")).status).toBe(404);
  expect((await get("/ja/areas/kansai/opengraph-image")).headers.get("content-type")).toMatch(/^image\//);
});

it("lists its festivals for machines in the order of the page", async () => {
  const page = await html("/ja/this-week");
  const lists = dataOf(page, "ItemList").map((text) => JSON.parse(text) as { itemListElement: { url: string }[] });
  const addresses = lists.flatMap(({ itemListElement }) => itemListElement.map(({ url }) => new URL(url).pathname));
  expect(addresses.filter((address) => !page.includes(`href="${address}"`))).toEqual([]);
});

it("points AI assistants and search engines to every part", async () => {
  const guide = await (await get("/llms.txt")).text();
  expect(guide).toContain("(http://localhost:3000/en/areas/hyogo/this-week)");
  const index = await get("/sitemap-index.xml");
  expect(index.headers.get("content-type")).toBe("application/xml");
  const parts = Array.from((await index.text()).matchAll(/<loc>([^<]+)<\/loc>/g), ([, address = ""]) => address);
  const listed = Array.from((await html("/robots.txt")).matchAll(/^Sitemap: (\S+)$/gm), ([, address = ""]) => address);
  expect(listed).toEqual(["http://localhost:3000/sitemap-index.xml"]);
  expect(parts.length).toBeGreaterThan(1);
  for (const part of parts) expect((await get(new URL(part).pathname)).status).toBe(200);
});
