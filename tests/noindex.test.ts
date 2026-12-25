import { afterEach, expect, it, vi } from "vitest";
import config from "../next.config";
import robots from "../src/app/robots";

afterEach(() => {
  vi.unstubAllEnvs();
});

const EVERY_ADDRESS = "/:path*";

const robotsTags = async () =>
  ((await config.headers?.()) ?? []).flatMap(({ source, headers }) =>
    headers.filter(({ key }) => key === "X-Robots-Tag").map(({ value }) => ({ source, value })),
  );

it("asks search engines to leave every address out while the variable is set", async () => {
  vi.stubEnv("YOIBI_NOINDEX", "1");
  expect(await robotsTags()).toEqual([{ source: EVERY_ADDRESS, value: "noindex, nofollow" }]);
});

it.each([undefined, ""])("lets search engines in when the variable is %o", async (value) => {
  vi.stubEnv("YOIBI_NOINDEX", value);
  expect(await robotsTags()).toEqual([]);
});

it("leaves the pages open in robots.txt, so that crawlers can read the header", () => {
  expect(robots().rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/api/", "/data/"] });
});
