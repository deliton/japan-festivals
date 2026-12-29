import { afterEach, expect, it, vi } from "vitest";
import config from "../next.config";

afterEach(() => {
  vi.unstubAllEnvs();
});

const moved = async () => ((await config.redirects?.()) ?? []).filter(({ source }) => source === "/:path*");

it("sends the first address of the site to the same page of the new one, for good", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://yoibi.example/");
  expect(await moved()).toEqual([
    {
      source: "/:path*",
      has: [{ type: "host", value: "yoibi.vercel.app" }],
      destination: "https://yoibi.example/:path*",
      permanent: true,
    },
  ]);
});

it.each(["", "https://yoibi.vercel.app"])("sends nobody away while the address is %o", async (address) => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", address);
  expect(await moved()).toEqual([]);
});
