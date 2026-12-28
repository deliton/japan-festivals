import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import { must } from "@/lib/must";
import { listEvents } from "@/lib/queries";
import { rankEvents } from "@/lib/ranked";
import { score } from "@/lib/ranking";
import type { EventSummary } from "@/lib/types";
import { makeVersions } from "./versions";
import { SAMPLE } from "./expectations";

const db = openDatabase(SAMPLE);
const TARUMI = { lat: 34.63, lon: 135.054 };
const today = "2027-01-01";
const all = { today, limit: 100 } as const;
const ids = (events: EventSummary[]) => events.map((event) => event.occurrence_id).toSorted((a, b) => a - b);

describe("ranking by place and date", () => {
  it("matches a full scan of what is near", () => {
    const near = { places: [TARUMI], radiusKm: 5 };
    const { items, total } = rankEvents(db, { near }, { ...all, sort: "distance" });
    const scan = listEvents(db, {}, 1000).items.filter(
      (event) => event.lat !== null && distanceKm(TARUMI, { lat: event.lat, lon: must(event.lon) }) <= 5,
    );
    expect(ids(items)).toEqual(ids(scan));
    expect(total).toBe(scan.length);
    expect(total).toBeGreaterThan(5);
    expect(
      items.every((event, index) => index === 0 || must(items[index - 1]?.distance_km) <= must(event.distance_km)),
    ).toBe(true);
  });

  it("orders by date like the plain list", () => {
    const { items } = rankEvents(db, {}, { ...all, sort: "date" });
    expect(items.map((event) => event.start_date)).toEqual(
      listEvents(db, {}, 100).items.map((event) => event.start_date),
    );
  });

  it("names the closest of several places and counts the others a little less than home", () => {
    const nagata = { lat: 34.66, lon: 135.15 };
    const { items } = rankEvents(db, { near: { places: [nagata, TARUMI] } }, { ...all, sort: "best" });
    expect(items).toHaveLength(26);
    expect(items.find((event) => event.name_ja === "塩屋 盆踊り")).toMatchObject({ near_index: 1 });
    expect(items.find((event) => event.name_ja === "真陽盆おどり大会")).toMatchObject({ near_index: 0 });
    const event = {
      tier: 0,
      scale: "neighbourhood",
      state: "expected",
      month: 10,
      year: 2027,
      start_date: today,
      end_date: today,
    } as const;
    expect(score(event, today, [0]) - score(event, today, [1000, 0])).toBeCloseTo(7);
  });
});

describe("ranking of crowded days", () => {
  it("folds a crowded day after its third neighbourhood event and loses nobody", () => {
    const crowded = makeVersions().copy(1);
    crowded.exec("UPDATE occurrence SET start_date = '2027-10-09', end_date = '2027-10-09', state = 'expected'");
    const { items, folded, total } = rankEvents(crowded, {}, { ...all, sort: "best", fold: true });
    const neighbours = items.filter((event) => event.scale === "neighbourhood");
    expect(neighbours).toHaveLength(3);
    expect(folded).toEqual([
      { date: "2027-10-09", total: total - items.length, after: must(neighbours[2]).occurrence_id },
    ]);
    const first = rankEvents(crowded, {}, { today, sort: "best", fold: true, limit: 1 });
    expect(first).toMatchObject({ total: 26, next: 1, folded: [] });
  });

  it("scores the worked example of the design brief", () => {
    const base = {
      tier: 0,
      scale: "neighbourhood",
      state: "expected",
      month: 10,
      year: 2027,
      end_date: "2027-10-10",
    } as EventSummary;
    const at = (change: Partial<EventSummary>, km: number) => score({ ...base, ...change }, "2027-10-05", [km]);
    expect(at({ start_date: "2027-10-10", scale: "regional" }, 6)).toBeCloseTo(76.5, 0);
    expect(at({ start_date: "2027-10-08" }, 1)).toBeCloseTo(75.8, 1);
    expect(at({ start_date: "2027-10-09", state: "uncertain" }, 2)).toBeCloseTo(68.1, 0);
    expect(at({ start_date: "2027-10-09", state: "cancelled" }, 0)).toBe(0);
    expect(score({ ...base, start_date: "2027-10-09", tier: 3 }, "2027-10-05", [999, 187])).toBeCloseTo(90.9, 0);
    expect(at({ start_date: "2027-10-09", tier: 2 }, 40)).toBeGreaterThan(at({ start_date: "2027-10-09" }, 1));
  });
});

describe("ranking of what is over", () => {
  it("gives nothing for the date once a festival has ended", () => {
    const event = {
      tier: 0,
      scale: "neighbourhood",
      state: "expected",
      month: 10,
      year: 2027,
      start_date: "2027-10-09",
      end_date: "2027-10-10",
    } as const;
    expect(score(event, "2027-10-10", []) - score(event, "2027-10-11", [])).toBeCloseTo(35);
    const month = { ...event, start_date: null, end_date: null };
    expect(score(month, "2027-10-31", []) - score(month, "2027-11-01", [])).toBeCloseTo(35);
  });
});
