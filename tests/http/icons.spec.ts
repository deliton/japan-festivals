import { expect, it } from "vitest";
import { get, html, json } from "./requests";

const bytes = async (path: string) => {
  const answer = await get(path);
  return { type: answer.headers.get("content-type"), body: Buffer.from(await answer.arrayBuffer()) };
};

const sideOf = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)];

it("gives every page the icons of the site, also a page that does not exist", async () => {
  for (const path of ["/ja", "/en/areas", "/nowhere"]) {
    const page = await html(path);
    const icons = Array.from(page.matchAll(/<link rel="(?:apple-touch-)?icon" href="([^"]+)"[^>]*sizes="(\d+)x\d+"/g));
    expect(icons.map(([, , side]) => Number(side))).toEqual([48, 96, 192, 180]);
    expect(page).toContain('<link rel="manifest" href="/manifest.webmanifest"/>');
    for (const [, address = "", side] of icons) {
      const { type, body } = await bytes(address);
      expect(type).toBe("image/png");
      expect(sideOf(body)).toEqual([Number(side), Number(side)]);
    }
  }
});

it("answers /favicon.ico with three sizes", async () => {
  const { type, body } = await bytes("/favicon.ico");
  expect(type).toBe("image/x-icon");
  expect([body.readUInt16LE(2), body.readUInt16LE(4)]).toEqual([1, 3]);
  const sides = [0, 1, 2].map((index) => {
    const entry = 6 + index * 16;
    const start = body.readUInt32LE(entry + 12);
    const png = body.subarray(start, start + body.readUInt32LE(entry + 8));
    return [body.readUInt8(entry), ...sideOf(png)];
  });
  expect(sides).toEqual([16, 32, 48].map((side) => [side, side, side]));
});

it("describes the site for a home screen", async () => {
  const { name, start_url, icons } = await json<{
    name: string;
    start_url: string;
    icons: { src: string; sizes: string; purpose: string }[];
  }>("/manifest.webmanifest");
  expect([name, start_url]).toEqual(["よいび 祭りと花火", "/"]);
  expect(icons.map(({ sizes, purpose }) => `${sizes} ${purpose}`)).toEqual([
    "192x192 any",
    "192x192 maskable",
    "512x512 any",
    "512x512 maskable",
  ]);
  for (const { src, sizes } of icons) {
    const [width, height] = sideOf((await bytes(src)).body);
    expect(`${width}x${height}`).toBe(sizes);
  }
});

it("names its publisher with a logo that opens", async () => {
  const [, address = ""] = /"logo":"[^"]*?(\/app-icon\/[^"]+)"/.exec(await html("/ja")) ?? [];
  const answer = await get(address);
  expect([address, answer.status, answer.headers.get("content-type")]).toEqual(["/app-icon/512.png", 200, "image/png"]);
});
