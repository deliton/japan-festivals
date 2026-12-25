import { existsSync, globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { LANGS } from "@/lib/dates";
import { ahead, type Shown, shown } from "@/app/_data/landing";
import { BAND } from "@/components/home/app-band";
import { HERO_SHOTS } from "@/components/home/hero";
import { APP_HERO } from "@/components/app-page/hero";
import { opening } from "@/components/home/slides";
import { dateParts } from "@/components/landing/big-date";
import { CAPTURED, captureOf } from "@/components/landing/phone";
import { SCREEN_PHOTOS } from "@/components/landing/screen-photos";
import { commons, pageOf, type ShotName, SHOTS } from "@/components/landing/shots";
import { photoAt, photoSet } from "@/components/landing/sizes";

const at = (name: ShotName, start_date: string) => ({ name, event: { start_date } }) as unknown as Shown;

interface Row {
  id: number;
  events: number[];
  places: number[];
  author: string | null;
  licence: string;
  page_url: string | null;
}

const rows = globSync("data/media/images/*/*.json").flatMap((path) =>
  (JSON.parse(readFileSync(path, "utf8")) as Row[]).map((row) => ({ ...row, folder: path.split("/").at(-2) })),
);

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

test("every photo has its credit and its copies in the repository", () => {
  const large = new Set([...HERO_SHOTS, ...Object.values(BAND), ...Object.values(APP_HERO)]);
  const gaps = names.filter((name) => {
    const row = rows.find(
      ({ page_url }) => page_url && decodeURIComponent(page_url) === decodeURIComponent(pageOf(name)),
    );
    const widths = large.has(name) ? ([640, 1280, 1920] as const) : ([640, 1280] as const);
    const copies = widths.map((width) => `public/photos/${row?.folder}/${row?.id}-${width}.webp`);
    return !(row?.author && row.licence && row.events.includes(SHOTS[name].event) && copies.every(existsSync));
  });
  expect(gaps).toEqual([]);
});

test("a photo without a row in the data is left out", () => {
  expect(shown(names, "2027-01-01").every(({ name }) => name in SHOTS)).toBe(true);
  expect(ahead(names, "2099-01-01")).toEqual([]);
});

test("the captures in the repository are exactly the ones a phone can show", () => {
  const files = CAPTURED.flatMap((screen) =>
    LANGS.flatMap((lang) => (["light", "dark"] as const).map((mode) => `public${captureOf(screen, lang, mode)}`)),
  );
  expect(globSync("public/app/**/*.*").toSorted()).toEqual(files.toSorted());
});

test("every photo inside an app screen has its credit in the data", () => {
  const place = new Map([
    [272020022, 272020004],
    [272020028, 272020006],
  ]);
  const gaps = Object.values(SCREEN_PHOTOS)
    .flat()
    .filter(({ event, file }) => {
      const row = rows.find(({ page_url }) => decodeURIComponent(page_url ?? "") === decodeURIComponent(commons(file)));
      const isLinked = row?.events.includes(event) || row?.places.includes(place.get(event) ?? 0);
      return !(row?.author && row.licence && isLinked);
    });
  expect(gaps).toEqual([]);
});

test("the page opens on the wanted festival unless another is close", () => {
  const night = [at("imamiya", "2027-01-09"), at("yodogawa", "2027-10-16")];
  expect(opening(night, "yodogawa", "2026-12-01")).toBe(1);
  expect(opening(night, "yodogawa", "2027-01-05")).toBe(0);
  expect(opening([], "yodogawa", "2027-01-05")).toBe(0);
});
