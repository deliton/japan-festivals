import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Areas } from "@/lib/areas";
import type { listCredits, Source } from "@/lib/credits";
import type { Days } from "@/lib/days";
import type { MapView } from "@/lib/map";
import type { RankedPage } from "@/lib/ranked";
import type { suggest } from "@/lib/suggest";
import type { EventDetail } from "@/lib/types";
import type { Manifest } from "@/lib/updates";
import { must } from "../../src/lib/must";

interface Problem {
  error: { code: string; parameter: string | null; message: string };
}

const PORT = 3917;
const base = `http://127.0.0.1:${PORT}`;
let server: ChildProcess;
const get = (path: string, init?: RequestInit) => fetch(`${base}${path}`, { redirect: "manual", ...init });
const json = async <Answer>(path: string) => (await (await get(path)).json()) as Answer;
const html = async (path: string) => (await fetch(`${base}${path}`)).text();
const sitemapJa = async () => {
  const listed = (await html("/robots.txt")).matchAll(/^Sitemap: \S+(\/sitemap\/ja-\d+\.xml)$/gm);
  return (await Promise.all(Array.from(listed, ([, path]) => html(path ?? "")))).join("");
};
const JA = "塩屋-盆踊り-神戸市垂水区";
const EN = "塩屋-盆踊り-tarumi-kobe";
let shioya: number;

beforeAll(async () => {
  server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "ignore" });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (
      await get("/robots.txt").then(
        (answer) => answer.ok,
        () => false,
      )
    )
      break;
    await new Promise((done) => setTimeout(done, 200));
  }
  shioya = must((await json<RankedPage>("/api/v1/events?from=2027-01-01&q=塩屋+盆踊り")).items[0]).id;
});

afterAll(() => {
  server.kill();
});

it("serves a date range", async () => {
  const { items, next, total } = await json<RankedPage>(
    "/api/v1/events?from=2027-08-28&to=2027-08-28&undated=0&limit=2",
  );
  expect(items).toHaveLength(2);
  expect([next, total]).toEqual([2, 3]);
  expect(items.every((item) => must(item.start_date) <= "2027-08-28" && must(item.end_date) >= "2027-08-28")).toBe(
    true,
  );
});

it("serves what is near up to three places", async () => {
  const { items } = await json<RankedPage>(
    "/api/v1/events?near=34.63,135.08;34.66,135.15&radius_km=3&from=2027-01-01&sort=distance",
  );
  expect(items.length).toBeGreaterThan(0);
  expect(items.every((item) => must(item.distance_km) <= 3 && [0, 1].includes(must(item.near_index)))).toBe(true);
});

it("serves the days of a month", async () => {
  const { days, undated } = await json<Days>("/api/v1/days?from=2027-08-01&to=2027-08-31");
  expect(days.find((day) => day.date === "2027-08-28")).toMatchObject({ total: 3, confirmed: 0 });
  expect(undated).toEqual([{ month: "2027-08", total: 1 }]);
});

it("keeps only what has the rank asked for, and says why", async () => {
  const { items } = await json<RankedPage>("/api/v1/events?tier=silver");
  expect(items.map(({ id, tier }) => ({ id, tier }))).toEqual([{ id: 1045, tier: 3 }]);
  const { tier_reasons } = await json<EventDetail>("/api/v1/events/1045");
  expect(tier_reasons.map(({ criterion }) => criterion)).toEqual(["article", "visitors"]);
  for (const page of ["list", "map", "calendar/2027-01"])
    expect(await html(`/ja/${page}?tier=gold`)).toContain("神戸ルミナリエ");
});

it("serves the map area", async () => {
  const country = await json<MapView>("/api/v1/map?bbox=122,24,154,46&zoom=5&from=2027-07-01&to=2027-08-31");
  expect(country.clusters.length).toBeLessThanOrEqual(60);
  expect(country.clusters[0]?.total).toBeGreaterThan(5);
  expect((await get("/api/v1/map?bbox=122,24,154,46&zoom=14")).status).toBe(400);
  const street = await json<MapView>("/api/v1/map?bbox=135.05,34.61,135.1,34.65&zoom=15&from=2027-01-01");
  expect(street.pins.length).toBeGreaterThan(0);
});

it("serves one event and answers 404 for an unknown one", async () => {
  expect((await json<EventDetail>(`/api/v1/events/${shioya}`)).event.name_ja).toBe("塩屋 盆踊り");
  for (const id of ["1", "abc"]) {
    const missing = await get(`/api/v1/events/${id}`);
    expect(missing.status).toBe(404);
    expect(((await missing.json()) as Problem).error.code).toBe("not_found");
  }
});

it("serves the search field, the areas, the sources and the credits", async () => {
  const found = await json<ReturnType<typeof suggest>>("/api/v1/search?q=長田");
  expect(found.areas.map((area) => area.code)).toEqual(["28106"]);
  expect((await json<Areas>("/api/v1/areas")).prefectures).toHaveLength(47);
  expect((await json<{ items: Source[] }>("/api/v1/sources")).items[0]?.id).toBe("kobe-city");
  expect((await json<ReturnType<typeof listCredits>>("/api/v1/credits?q=saigen")).total).toBe(1);
});

it("publishes a manifest and the file it names", async () => {
  const manifest = await json<Manifest>("/data/manifest.json");
  const answer = await get(`${manifest.base_url}${manifest.full.file}`);
  const file = Buffer.from(await answer.arrayBuffer());
  expect(answer.headers.get("cache-control")).toContain("immutable");
  expect(file.length).toBe(manifest.full.bytes);
  expect(createHash("sha256").update(file).digest("hex")).toBe(manifest.full.sha256);
});

it("lets the network keep an answer until midnight in Japan at most", async () => {
  const cache = (await get("/api/v1/events")).headers.get("cache-control");
  const seconds = Number(/s-maxage=(\d+)/.exec(cache ?? "")?.[1]);
  expect(seconds).toBeGreaterThan(0);
  expect(seconds).toBeLessThanOrEqual(86_400);
});

it.each([
  ["/api/v1/events?from=2027-13-01", "from"],
  ["/api/v1/events?limit=0", "limit"],
  ["/api/v1/events?limit=101", "limit"],
  ["/api/v1/events?state=maybe", "state"],
  ["/api/v1/events?from=2027-02-01&to=2027-01-01", "from"],
  ["/api/v1/events?form=2027-01-01", "form"],
  ["/api/v1/events?from=2027-01-01&from=2027-01-02", "from"],
  ["/api/v1/events?near=0,0", "near"],
  ["/api/v1/events?near=34,135;34,135;34,135;34,135", "near"],
  ["/api/v1/events?radius_km=5", "radius_km"],
  ["/api/v1/events?city=1", "city"],
  ["/api/v1/days?from=2027-01-01", "to"],
  ["/api/v1/days?from=2027-01-01&to=2029-01-01", "to"],
  ["/api/v1/events?tier=platinum", "tier"],
  ["/api/v1/events?platinum=1", "platinum"],
  ["/api/v1/map?bbox=1,2,3&zoom=5", "bbox"],
  ["/api/v1/map?bbox=135,34,134,35&zoom=5", "bbox"],
  ["/api/v1/map?bbox=134,34,135,35", "zoom"],
  ["/api/v1/search", "q"],
  ["/api/v1/credits?ids=a", "ids"],
])("answers 400 to %s", async (path, parameter) => {
  const answer = await get(path);
  expect(answer.status).toBe(400);
  const { error } = (await answer.json()) as Problem;
  expect(error).toMatchObject({ code: "bad_parameter", parameter });
  expect(error.message).toBeTruthy();
});

it("sends the visitor to a language", async () => {
  expect((await get("/", { headers: { "accept-language": "en-US,en" } })).headers.get("location")).toBe("/en");
  expect((await get("/", { headers: { "accept-language": "ja" } })).headers.get("location")).toBe("/ja");
});

it("renders the list in both languages", async () => {
  const ja = await html("/ja/list?from=2027-08-28&to=2027-08-28");
  expect(ja).toContain('<html lang="ja"');
  expect(ja).toContain("例年の見込み");
  expect(ja).toContain('name="robots" content="noindex, follow"');
  const en = await html("/en");
  expect(en).toContain("<title>Yoibi: matsuri and fireworks in Japan, dates and map</title>");
  expect(en).toContain('hrefLang="ja"');
  expect(en).toContain('"@type":"WebSite"');
  expect(en).toContain('property="og:site_name" content="Yoibi, festivals and fireworks in Japan"');
  expect((await get("/ja/list?from=nonsense")).status).toBe(200);
  expect((await get("/fr")).status).toBe(404);
});

it("names the site and gives a picture to every page that is shared", async () => {
  const paths = [
    "",
    "/areas",
    "/areas/hyogo",
    "/areas/hyogo/this-weekend",
    "/calendar",
    "/map",
    "/app",
    "/about",
    "/sources",
  ];
  const pages = await Promise.all(paths.map((path) => html(`/ja${path}`)));
  for (const page of pages) {
    expect(page).toContain('property="og:site_name" content="よいび 祭りと花火"');
    expect(page).toContain('property="og:locale" content="ja_JP"');
    expect(page).toMatch(/property="og:image" content="[^"]*\/ja\/opengraph-image\/home/);
    expect(page).toContain('name="twitter:card" content="summary_large_image"');
  }
  expect((await get("/ja/opengraph-image/home")).headers.get("content-type")).toBe("image/png");
});

it("renders an event with its warning, links and metadata", async () => {
  const ja = await html(`/ja/events/${shioya}`);
  expect(ja).toContain(
    "<title>塩屋 盆踊り（神戸市垂水区）｜例年の見込み 2027年8月28日(土)〜8月29日(日)｜よいび</title>",
  );
  expect(ja).toContain("主催者の発表はまだありません");
  expect(ja).toMatch(new RegExp(`rel="canonical" href="[^"]*/ja/events/${encodeURIComponent(JA)}"`));
  expect(ja).toMatch(new RegExp(`hrefLang="en" href="[^"]*/en/events/${encodeURIComponent(EN)}"`));
  expect(ja).toContain('"@type":"BreadcrumbList"');
  expect(ja).not.toContain('"@type":"Event"');
  expect(ja).toContain('property="og:site_name" content="よいび 祭りと花火"');
  expect(ja).toMatch(/property="og:image" content="[^"]*\/events\/[^"]*\/opengraph-image\/expected-/);
  expect(ja).not.toContain("adsbygoogle");
  const en = await html(`/en/events/${shioya}`);
  expect(en).toContain('<html lang="en"');
  expect(en).toContain("Expected date");
  expect((await get("/ja/events/1")).status).toBe(404);
});

it("leads every other address of a festival to the current one for good", async () => {
  const others = [`${shioya}`, encodeURIComponent(EN), encodeURIComponent("塩屋音頭の夕べ-神戸市垂水区")];
  for (const address of others) {
    const answer = await get(`/ja/events/${address}`);
    expect(answer.status, address).toBe(308);
    expect(answer.headers.get("location")).toBe(`/ja/events/${encodeURIComponent(JA)}`);
  }
  const nada = "灘のだんじり祭り-神戸市灘区";
  const typed = await get(`/ja/events/${encodeURIComponent(nada.normalize("NFD"))}`);
  expect([typed.status, typed.headers.get("location")]).toEqual([308, `/ja/events/${encodeURIComponent(nada)}`]);
  expect((await get(`/ja/events/${encodeURIComponent(JA)}`)).status).toBe(200);
  expect((await get(`/ja/events/${encodeURIComponent("ない祭り")}`)).status).toBe(404);
  expect(await html(`/ja/list?q=${encodeURIComponent("塩屋")}`)).toContain(`/ja/events/${encodeURIComponent(JA)}"`);
});

it("shows the photo with its label and puts the credit at the end", async () => {
  const [umi] = (await json<RankedPage>("/api/v1/events?from=2027-01-01&q=海神社+盆踊り")).items;
  const ja = await html(`/ja/events/${umi?.id}`);
  expect(ja).toContain("神社の写真");
  expect(ja.indexOf("写真クレジット")).toBeGreaterThan(ja.indexOf("出典"));
  expect(ja.indexOf("Saigen Jiro")).toBeGreaterThan(ja.indexOf("写真クレジット"));
  const en = await html(`/en/events/${umi?.id}`);
  expect(en).toContain("Photo of the shrine");
  expect(en).toContain("Photo credits");
  expect(await html(`/ja/events/${shioya}`)).not.toContain("写真クレジット");
});

it("answers what is on this weekend, for every reader, in the first answer of the server", async () => {
  for (const path of ["/ja/this-weekend", "/ja/areas/hyogo/this-weekend", "/en/areas/hyogo/kobe/this-weekend"]) {
    const answer = await get(path, { headers: { "User-Agent": "OAI-SearchBot/1.3" } });
    const page = await answer.text();
    expect([path, answer.status, answer.headers.get("cache-control")?.includes("no-store")]).toEqual([path, 200, true]);
    expect(page.indexOf("<title>")).toBeLessThan(page.indexOf("</head>"));
    expect(page).toMatch(path.startsWith("/ja") ? /<h1>.*今週末の祭り・花火<\/h1>/ : /<h1>.* this weekend<\/h1>/);
  }
  const hyogo = await html("/ja/areas/hyogo/this-weekend");
  expect(hyogo).not.toContain('name="robots"');
  expect(hyogo).toMatch(/<main[^]*\d{4}年\d+月\d+日\([^)]\)[^<]*、兵庫県の祭り・花火の掲載は/);
  expect(await html("/ja/areas/tokyo/this-weekend")).toContain('content="noindex, follow"');
  expect(await sitemapJa()).toContain("/ja/areas/hyogo/this-weekend<");
});

it("marks announced dates for search engines and lists the pages for them", async () => {
  const [luminarie] = (await json<RankedPage>("/api/v1/events?from=2027-01-01&q=ルミナリエ")).items;
  expect(await html(`/en/events/${luminarie?.id}`)).toContain('"startDate":"2027-01-29"');
  expect(await sitemapJa()).toContain(`/ja/events/${encodeURIComponent(JA)}<`);
  expect(await html("/robots.txt")).toContain("Disallow: /api/");
  const guide = await get("/llms.txt");
  expect(guide.headers.get("content-type")).toBe("text/plain; charset=utf-8");
  const text = await guide.text();
  expect(text).toMatch(/\/en\/areas\/hyogo\/this-weekend\)/);
  expect(text).toContain("separate from other apps and products of the same name");
});
