import { describe, expect, it } from "vitest";
import shared from "../data/ranking-cases.json";
import { openDatabase } from "@/lib/db";
import { isOver } from "@/lib/edition";
import { distanceKm } from "@/lib/geo";
import { must } from "@/lib/must";
import { listEvents } from "@/lib/queries";
import { inOrder, rankEvents } from "@/lib/ranked";
import { listDay, score } from "@/lib/ranking";
import type { EventSummary, Scale, State, Tier } from "@/lib/types";
import { makeVersions } from "./versions";
import { SAMPLE } from "./expectations";

const db = openDatabase(SAMPLE);
const TARUMI = { lat: 34.63, lon: 135.054 };
const today = "2027-01-01";
const all = { today, limit: 100 } as const;
const pointOf = (wanted: string) => must(shared.places.find(({ name }) => name === wanted));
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
    expect(score(event, today, [0]) - score(event, today, [1000, 0])).toBeCloseTo(4);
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
});

describe("the order shared with the app", () => {
  const rows = shared.events.map(({ id, rank, start, end, ...event }) => ({
    ...event,
    id,
    occurrence_id: id,
    tier: rank as Tier,
    scale: event.scale as Scale,
    state: event.state as State,
    start_date: start,
    end_date: end,
  }));

  it.each(shared.cases)("on $today from $places", ({ today: day, places, best, date, days }) => {
    const points = places.map(pointOf);
    const ahead = rows.filter((event) => event.state !== "cancelled" && !isOver(event, day));
    const ranked = inOrder(ahead, points, day, "best");
    expect(ranked.map(({ row }) => row.id)).toEqual(best);
    ranked.forEach(({ value }, index) => {
      expect(value).toBeCloseTo(-must(days[index]), 0);
    });
    expect(inOrder(ahead, points, day, "date").map(({ row }) => row.id)).toEqual(date);
  });
});

describe("ranking of what is far away in time", () => {
  const event = { scale: "national", month: null, year: 2027 } as const;
  const on = (start_date: string) => ({ ...event, start_date, end_date: start_date });

  it("never puts gold ten months away above anything of the next four months", () => {
    const gold = score({ ...on("2027-11-02"), tier: 3, state: "confirmed" }, "2027-01-02", [0]);
    const least = { tier: 0, scale: "neighbourhood", state: "uncertain" } as const;
    expect(score({ ...on("2027-05-02"), ...least }, "2027-01-02", [2000])).toBeGreaterThan(gold);
  });

  it("keeps famous festivals ahead of small ones of the same week", () => {
    const week = { ...on("2027-01-09"), state: "expected" } as const;
    const scores = ([0, 1, 2, 3] as const).map((tier) => score({ ...week, tier }, "2027-01-02", [30]));
    expect(scores).toEqual(scores.toSorted((a, b) => a - b));
    expect(new Set(scores).size).toBe(4);
  });
});

describe("the day a festival stands at in the list", () => {
  const run = { start_date: "2026-11-20", end_date: "2027-03-14", month: 11, year: 2026, state: "confirmed" } as const;

  it("is the first day, and the last one once it has begun", () => {
    expect(listDay(run, "2026-11-20")).toBe("2026-11-20");
    expect(listDay(run, "2027-01-02")).toBe("2027-03-14");
    expect(listDay({ ...run, start_date: null, end_date: null }, "2026-11-02")).toBe("2026-11-99");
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
    expect(score(event, "2027-10-10", []) - score(event, "2027-10-11", [])).toBeCloseTo(365);
    const month = { ...event, start_date: null, end_date: null };
    expect(score(month, "2027-10-31", []) - score(month, "2027-11-01", [])).toBeCloseTo(365);
  });
});
