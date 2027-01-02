import { resolveSitemap } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

const SITE = "https://yoibi.vercel.app";
const MOST_BYTES = 15_000_000;

async function readParts() {
  const { default: sitemap, generateSitemaps } = await import("@/app/sitemap");
  const ids = (await generateSitemaps()).map(({ id }) => id);
  const pages = await Promise.all(ids.map((id) => sitemap({ id: Promise.resolve(id) })));
  return ids.map((id, index) => ({ id, pages: pages[index] ?? [] }));
}

let parts: Awaited<ReturnType<typeof readParts>>;

beforeAll(async () => {
  vi.stubEnv("YOIBI_DATABASE", "db/yoibi.sqlite");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE);
  parts = await readParts();
}, 60_000);

afterAll(() => {
  vi.unstubAllEnvs();
});

const addressesOf = (lang: string) =>
  parts.filter(({ id }) => id.startsWith(`${lang}-`)).flatMap(({ pages }) => pages.map(({ url }) => url));

it("keeps every part of the real sitemap well under the 20 MB that Vercel publishes", () => {
  const sizes = parts.map(({ id, pages }) => ({ id, bytes: Buffer.byteLength(resolveSitemap(pages)) }));
  expect(sizes.length).toBeGreaterThan(2);
  expect(sizes.filter(({ bytes }) => bytes > MOST_BYTES)).toEqual([]);
  expect(parts.filter(({ pages }) => pages.length === 0 || pages.length > 10_000)).toEqual([]);
});

it.each(["ja", "en"] as const)("names every page of the site once in %s, in the same order each time", async (lang) => {
  const { sitePages } = await import("@/app/_data/site-pages");
  const addresses = addressesOf(lang);
  expect(addresses).toEqual(sitePages().map(({ paths }) => `${SITE}${paths[lang]}`));
  expect(new Set(addresses).size).toBe(addresses.length);
});

it.each(["Googlebot", "Claude-SearchBot", "OAI-SearchBot", "bingbot", "PerplexityBot"])(
  "names no page that robots.txt closes to %s",
  async (name) => {
    const { closedTo } = await import("./robots-rules");
    const isClosed = closedTo(name);
    const addresses = [...addressesOf("ja"), ...addressesOf("en")].map((address) => address.slice(SITE.length));
    expect(addresses.length).toBeGreaterThan(80_000);
    expect(addresses.filter(isClosed)).toEqual([]);
  },
);

it("names every part in the index that robots.txt gives", async () => {
  const [{ default: robots }, { GET }] = await Promise.all([
    import("@/app/robots"),
    import("@/app/sitemap-index.xml/route"),
  ]);
  expect(robots().sitemap).toBe(`${SITE}/sitemap-index.xml`);
  const named = Array.from((await GET().text()).matchAll(/<loc>([^<]+)<\/loc>/g), ([, address]) => address);
  expect(named).toEqual(parts.map(({ id }) => `${SITE}/sitemap/${id}.xml`));
});
