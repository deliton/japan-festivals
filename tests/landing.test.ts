import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { ahead, type Shown, shown } from "@/app/_data/landing";
import { opening } from "@/components/home/slides";
import { dateParts } from "@/components/landing/big-date";
import { pageOf, type ShotName, SHOTS } from "@/components/landing/shots";
import { photoAt, photoSet } from "@/components/landing/sizes";

const at = (name: ShotName, start_date: string) => ({ name, event: { start_date } }) as unknown as Shown;

const names = Object.keys(SHOTS) as ShotName[];

test("a date that is not confirmed never looks exact", () => {
  const dated = { start_date: "2027-01-09", month: 1 };
  expect(dateParts({ ...dated, state: "expected" }, "ja")).toEqual({ before: "", day: "1.9", after: "" });
  expect(dateParts({ ...dated, state: "uncertain" }, "ja").after).toBe("ごろ");
  expect(dateParts({ ...dated, state: "uncertain" }, "en")).toEqual({ before: "around", day: "Jan 9", after: "" });
});

test("a month without a day shows only the month", () => {
  const undated = { start_date: null, month: 10, state: "month_only" } as const;
  expect(dateParts(undated, "ja")).toEqual({ before: "", day: "10", after: "月" });
  expect(dateParts(undated, "en").day).toBe("Oct");
  expect(dateParts({ ...undated, month: null }, "ja").day).toBe("?");
});

test("each width has its own copy of the photo", () => {
  const url = "/photos/27/272020001-1280.webp";
  expect(photoAt(url, 640)).toBe("/photos/27/272020001-640.webp");
  expect(photoSet({ url }, 640, 1280)).toBe("/photos/27/272020001-640.webp 640w, /photos/27/272020001-1280.webp 1280w");
});

test("the page of a photo is written as Wikimedia Commons writes it", () => {
  expect(pageOf("boats")).toBe("https://commons.wikimedia.org/wiki/File:120725_Osaka_Tenjinmatsuri_Japan08bs.jpg");
  expect(pageOf("tsukuno")).toContain("2022_Miyayama%27%EF%BD%93_Danjiri");
  expect(new Set(names.map(pageOf)).size).toBe(names.length);
});

test("a photo is shown only from the copies in the repository", () => {
  const photos = shown(names, "2027-01-01");
  const copies = photos.flatMap(({ image: { url } }) => [photoAt(url, 640), photoAt(url, 1280)]);
  expect(copies.filter((path) => !existsSync(`public${path}`))).toEqual([]);
  expect(photos.every(({ image }) => image.author && image.licence && image.page_url)).toBe(true);
  expect(ahead(names, "2099-01-01")).toEqual([]);
});

test("the page opens on the wanted festival unless another is close", () => {
  const night = [at("imamiya", "2027-01-09"), at("yodogawa", "2027-10-16")];
  expect(opening(night, "yodogawa", "2026-12-01")).toBe(1);
  expect(opening(night, "yodogawa", "2027-01-05")).toBe(0);
  expect(opening([], "yodogawa", "2027-01-05")).toBe(0);
});
