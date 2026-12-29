import { readFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shareFonts } from "@/components/share/fonts";
import { phonePicture } from "@/components/share/phone-picture";
import { cutFor, photoPicture } from "@/components/share/photo";
import { pictureOf } from "@/components/share/picture";
import { database } from "@/lib/db";
import { must } from "@/lib/must";
import { listEvents } from "@/lib/queries";
import type { EventImage } from "@/lib/types";

afterEach(() => vi.unstubAllGlobals());

describe("the fonts of a share image", () => {
  it("keep the reason when they cannot be fetched", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    expect(await shareFonts(["祭り"])).toEqual({ missing: "Error: 503 from fonts.googleapis.com" });
  });
});

const PHOTO: EventImage = {
  id: 1,
  kind: "event",
  url: "/photos/26/261010001-1280.webp",
  width: 1280,
  height: 853,
  taken_year: null,
  taken_on: null,
  is_cropped: 0,
  changes: null,
  focus_x: null,
  focus_y: null,
  caption_ja: null,
  caption_en: null,
  author: "Ana",
  source_name: "Wikimedia Commons",
  page_url: null,
  licence: "CC BY 4.0",
  licence_url: null,
  credit_line: null,
};

describe("the photo of a share image", () => {
  const box = { width: 580, height: 630 };
  const nowhere = { focus_x: null, focus_y: null };

  it("is cut around the middle, or around the point to look at", () => {
    expect(cutFor({ width: 1280, height: 630 }, box, nowhere)).toEqual({ left: 350, top: 0, width: 580, height: 630 });
    expect(cutFor({ width: 1280, height: 630 }, box, { focus_x: 0.9, focus_y: 0.5 }).left).toBe(700);
    expect(cutFor({ width: 580, height: 1260 }, box, { focus_x: 0.5, focus_y: 0.1 }).top).toBe(0);
  });

  it("never asks for more than a small photo has", () => {
    const { left, top, width, height } = cutFor({ width: 400, height: 300 }, box, { focus_x: 1, focus_y: 1 });
    expect([left + width, top + height]).toEqual([400, 300]);
    expect(width / height).toBeCloseTo(580 / 630, 1);
  });

  it("comes from our own copies only, and a drawing takes its place when it cannot be read", async () => {
    const ask = vi.fn<() => Promise<Response>>(async () => new Response("", { status: 404 }));
    vi.stubGlobal("fetch", ask);
    expect(await photoPicture({ url: "https://www.city.example/photo.jpg", ...nowhere }, box)).toBeNull();
    expect(ask).not.toHaveBeenCalled();
    expect(await photoPicture(PHOTO, box)).toBeNull();
    expect(ask).toHaveBeenCalledOnce();
  });

  it("names its author and licence, and only then", async () => {
    const [event] = listEvents(database(), {}, 1).items;
    const photo = await readFile(`public${PHOTO.url}`);
    const subject = { event: must(event), images: [PHOTO] };
    vi.stubGlobal("fetch", async () => new Response(new Uint8Array(photo)));
    expect(await pictureOf(subject, "ja")).toMatchObject({ label: "", credit: "写真：Ana / CC BY 4.0" });
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
    expect(await pictureOf(subject, "en")).toMatchObject({ label: "Illustration", credit: "" });
  });
});

describe("the phone of the app page's share image", () => {
  it("shows the app in both languages, and a drawing when the screen cannot be read", async () => {
    vi.stubGlobal("fetch", async (url: string) => new Response(await readFile(`public${new URL(url).pathname}`)));
    const [ja, en] = [await phonePicture("ja"), await phonePicture("en")];
    expect([ja.label, en.label]).toEqual(["", ""]);
    expect(ja.picture).not.toBe(en.picture);
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    expect((await phonePicture("ja")).label).toBe("イラスト");
  });
});
