import { afterEach, expect, it, vi } from "vitest";
import config from "../next.config";
import robots from "../src/app/robots";

afterEach(() => {
  vi.unstubAllEnvs();
});

const searchRules = async () =>
  ((await config.headers?.()) ?? []).filter(({ headers }) => headers.some(({ key }) => key === "X-Robots-Tag"));

it.each(["1", "true"])("asks search engines to leave every address out when the variable is %o", async (value) => {
  vi.stubEnv("YOIBI_NOINDEX", value);
  expect(await searchRules()).toEqual([
    { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ]);
});

it.each([undefined, ""])("lets search engines in when the variable is %o", async (value) => {
  vi.stubEnv("YOIBI_NOINDEX", value);
  expect(await searchRules()).toEqual([]);
});

it("leaves the pages open in robots.txt, so that crawlers can read the header", () => {
  expect(robots().rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/api/", "/data/"] });
});
