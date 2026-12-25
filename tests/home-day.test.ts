import { expect, it } from "vitest";
import { kickOf } from "@/components/home/slides";
import { notOver } from "@/components/home/upcoming";
import { openDatabase } from "@/lib/db";
import { must } from "@/lib/must";
import { listEvents } from "@/lib/queries";

const events = listEvents(
  openDatabase("tests/sample/db/yoibi.sqlite"),
  { from: "2027-01-01", undated: false },
  5,
).items;

it("keeps a festival of several days until its last one", () => {
  const event = { ...must(events[0]), start_date: "2027-10-16", end_date: "2027-10-17" };
  const isShown = (today: string) => notOver([event], today).length === 1;
  expect(["2027-10-15", "2027-10-16", "2027-10-17", "2027-10-18"].map(isShown)).toEqual([true, true, true, false]);
});

it("counts the days of a slide from the day it is read", () => {
  const slide = {
    kind: "祭り",
    dates: { start_date: "2027-10-16", end_date: "2027-10-16", state: "confirmed" as const },
  };
  expect(kickOf(slide, "ja", "2027-10-06")).toBe("祭り · 10日後");
  expect(kickOf(slide, "ja", "2027-10-16")).toBe("祭り · 開催中");
  expect(kickOf(slide, "ja", "2027-10-17")).toBe("祭り");
});
