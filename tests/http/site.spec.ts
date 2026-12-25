import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "vitest";
import { must } from "../../src/lib/must";
import type { Cluster, NearItem, Page } from "@/lib/queries";
import type { EventDetail, EventSummary } from "@/lib/types";
import type { Plan } from "@/lib/updates";

interface MapAnswer {
  clusters: Cluster[];
  pins: EventSummary[];
}

type FullUpdate = Extract<Plan, { action: "full" }> & { base_path: string };

const PORT = 3917;
const base = `http://127.0.0.1:${PORT}`;
let server: ChildProcess;
const get = (path: string, init?: RequestInit) => fetch(`${base}${path}`, { redirect: "manual", ...init });
const json = async <Answer>(path: string) => (await (await get(path)).json()) as Answer;
const html = async (path: string) => (await get(path)).text();
let shioya: number;

beforeAll(async () => {
  server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "ignore" });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await get("/robots.txt").then(
      (answer) => answer.ok,
      () => false,
    );
    if (ready) break;
    await new Promise((done) => setTimeout(done, 200));
  }
  shioya = must((await json<Page>("/api/v1/events?from=2027-01-01&q=塩屋+盆踊り")).items[0]).id;
});

afterAll(() => {
  server.kill();
});

it("serves a date range", async () => {
  const { items, next } = await json<Page>("/api/v1/events?from=2027-08-28&to=2027-08-28&undated=0&limit=2");
  expect(items).toHaveLength(2);
  expect(next).toBe(2);
  expect(items.every((item) => must(item.start_date) <= "2027-08-28" && must(item.end_date) >= "2027-08-28")).toBe(
    true,
  );
});

it("serves what is near a point", async () => {
  const { items } = await json<{ items: NearItem[] }>(
    "/api/v1/near?lat=34.633&lon=135.077&radius_km=3&from=2027-01-01&sort=distance",
  );
  expect(items.length).toBeGreaterThan(0);
  expect(items.every((item) => item.distance_km <= 3)).toBe(true);
});

it("serves the map area", async () => {
  const country = await json<MapAnswer>("/api/v1/map?bbox=122,24,154,46&zoom=5&from=2027-07-01&to=2027-08-31");
  expect(country.clusters.length).toBeLessThanOrEqual(60);
  expect(country.clusters[0]?.total).toBeGreaterThan(5);
  const street = await json<MapAnswer>("/api/v1/map?bbox=135.05,34.61,135.1,34.65&zoom=15&from=2027-01-01");
  expect(street.pins.length).toBeGreaterThan(0);
});

it("serves one event and answers 404 for an unknown one", async () => {
  expect((await json<EventDetail>(`/api/v1/events/${shioya}`)).event.name_ja).toBe("塩屋 盆踊り");
  expect((await get("/api/v1/events/1")).status).toBe(404);
  expect((await get("/api/v1/events/abc")).status).toBe(404);
});

it("plans updates and serves the file it names", async () => {
  const current = await json<FullUpdate>("/api/v1/updates?version=0&schema=1");
  expect(current).toMatchObject({ action: "full", reason: "too_old" });
  const file = Buffer.from(await (await get(`${current.base_path}${current.file.file}`)).arrayBuffer());
  expect(file.length).toBe(current.file.bytes);
  expect(createHash("sha256").update(file).digest("hex")).toBe(current.file.sha256);
  expect(await json(`/api/v1/updates?version=${current.data_version}&schema=1`)).toMatchObject({ action: "none" });
});

it.each([
  "/api/v1/events?from=2027-13-01",
  "/api/v1/events?limit=0",
  "/api/v1/events?state=maybe",
  "/api/v1/events?from=2027-02-01&to=2027-01-01",
  "/api/v1/near",
  "/api/v1/near?lat=0&lon=0",
  "/api/v1/map?bbox=1,2,3&zoom=5",
  "/api/v1/map?bbox=135,34,134,35&zoom=5",
  "/api/v1/updates",
])("answers 400 to %s", async (path) => {
  const answer = await get(path);
  expect(answer.status).toBe(400);
  expect(((await answer.json()) as { error: string }).error).toBeTruthy();
});

it("sends the visitor to a language", async () => {
  expect((await get("/", { headers: { "accept-language": "en-US,en" } })).headers.get("location")).toBe("/en");
  expect((await get("/", { headers: { "accept-language": "ja" } })).headers.get("location")).toBe("/ja");
});

it("renders the list in both languages", async () => {
  const ja = await html("/ja?from=2027-08-28&to=2027-08-28");
  expect(ja).toContain('<html lang="ja">');
  expect(ja).toContain("例年の見込み");
  expect(ja).toContain('name="robots" content="noindex, follow"');
  const en = await html("/en");
  expect(en).toContain("<title>Yoibi: Matsuri &amp; Fireworks</title>");
  expect(en).toContain('hrefLang="ja"');
  expect((await get("/ja?from=nonsense")).status).toBe(200);
  expect((await get("/fr")).status).toBe(404);
});

it("renders an event with its warning, links and metadata", async () => {
  const ja = await html(`/ja/events/${shioya}`);
  expect(ja).toContain("<title>塩屋 盆踊り 2027 | よいび</title>");
  expect(ja).toContain("主催者の発表はまだありません");
  expect(ja).toMatch(new RegExp(`rel="canonical" href="[^"]*/ja/events/${shioya}"`));
  expect(ja).toMatch(new RegExp(`hrefLang="en" href="[^"]*/en/events/${shioya}"`));
  expect(ja).not.toContain("application/ld+json");
  expect(ja).not.toContain("adsbygoogle");
  const en = await html(`/en/events/${shioya}`);
  expect(en).toContain('<html lang="en">');
  expect(en).toContain("Expected date");
  expect((await get("/ja/events/1")).status).toBe(404);
});

it("shows the photo with its label and puts the credit at the end", async () => {
  const [umi] = (await json<Page>("/api/v1/events?from=2027-01-01&q=海神社+盆踊り")).items;
  const ja = await html(`/ja/events/${must(umi).id}`);
  expect(ja).toContain("神社の写真");
  expect(ja.indexOf("写真クレジット")).toBeGreaterThan(ja.indexOf("出典"));
  expect(ja.indexOf("Saigen Jiro")).toBeGreaterThan(ja.indexOf("写真クレジット"));
  const en = await html(`/en/events/${must(umi).id}`);
  expect(en).toContain("Photo of the shrine");
  expect(en).toContain("Photo credits");
  expect(await html(`/ja/events/${shioya}`)).not.toContain("写真クレジット");
});

it("marks announced dates for search engines and hides weak pages", async () => {
  const [luminarie] = (await json<Page>("/api/v1/events?from=2027-01-01&q=ルミナリエ")).items;
  expect(await html(`/en/events/${must(luminarie).id}`)).toContain('"startDate":"2027-01-29"');
  const sitemap = await html("/sitemap/ja.xml");
  expect(sitemap).toContain(`/ja/events/${shioya}<`);
  expect(await html("/robots.txt")).toContain("Disallow: /api/");
});
