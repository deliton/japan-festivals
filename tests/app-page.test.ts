import { expect, test } from "vitest";
import { kobeVenues, pickedInKobe, stateExamples } from "@/app/_data/app-page";
import { bigDate } from "@/components/app-page/big-date";
import { placeLights } from "@/components/app-page/lights";

const size = { width: 300, height: 330, margin: 30 };

test("lights keep north up, east right and stay inside the margin", () => {
  const [west, east] = placeLights(
    [
      { lat: 34.6, lon: 135, events: 1 },
      { lat: 34.7, lon: 135.25, events: 4 },
    ],
    size,
  );
  expect(west).toMatchObject({ x: 30, events: 1 });
  expect(east).toMatchObject({ x: 270, events: 4 });
  expect(east?.y).toBeLessThan(west?.y ?? 0);
});

test("a single venue sits in the middle and no venue draws nothing", () => {
  expect(placeLights([{ lat: 34.6, lon: 135, events: 1 }], size)).toEqual([{ x: 150, y: 165, events: 1 }]);
  expect(placeLights([], size)).toEqual([]);
});

test("a date that is not confirmed never looks exact", () => {
  const dated = { start_date: "2027-10-09", end_date: "2027-10-10", month: 10 };
  expect(bigDate({ ...dated, state: "expected" }, "ja")).toBe("10.9 – 10.10");
  expect(bigDate({ ...dated, state: "uncertain" }, "ja")).toBe("10.9 – 10.10ごろ");
  expect(bigDate({ ...dated, state: "uncertain" }, "en")).toBe("around 10.9 – 10.10");
  expect(bigDate({ start_date: null, end_date: null, month: 8, state: "month_only" }, "en")).toBe("Aug");
});

test("the examples come from one event of each state that the data holds", () => {
  expect(stateExamples("2027-01-01").map(({ event }) => event.state)).toEqual(["confirmed", "expected", "month_only"]);
});

test("the picked event of Kobe is one of at most 40 lights", () => {
  const picked = pickedInKobe("2027-01-01");
  expect(picked).toMatchObject({ state: "confirmed", prefecture_code: "28" });
  const venues = kobeVenues(picked);
  expect(venues.length).toBeLessThanOrEqual(40);
  expect(venues.some(({ lat, lon }) => lat === picked?.lat && lon === picked?.lon)).toBe(true);
  expect(pickedInKobe("2030-01-01")).toBeNull();
});
