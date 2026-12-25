import { afterEach, expect, it, vi } from "vitest";

const siteUrl = async (own: string, hosted: string) => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", own);
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", hosted);
  return (await import("@/lib/site")).SITE_URL;
};

afterEach(() => vi.unstubAllEnvs());

it("uses the address it is given, then the one of the host, then this computer", async () => {
  expect(await siteUrl("https://yoibi.example", "yoibi.vercel.app")).toBe("https://yoibi.example");
  expect(await siteUrl("", "yoibi.vercel.app")).toBe("https://yoibi.vercel.app");
  expect(await siteUrl("", "")).toBe("http://localhost:3000");
});
