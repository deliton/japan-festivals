import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { mapEvents } from "@/lib/map";
import { must } from "@/lib/must";
import { eventDetail, listEvents } from "@/lib/queries";
import { eventName, warningText, whenText } from "@/lib/text";
import { expectRuleSentences } from "./expectations";

const db = openDatabase("db/yoibi.sqlite");
const events = listEvents(db, {}, 100_000).items;
const towns = [...new Set(events.map((event) => event.city_code))];

describe("the data in this repository", () => {
  it("has festivals", () => {
    expect(events.length).toBeGreaterThan(0);
  });

  it.each(towns)("gives every festival of %s a page with a name, a date and a rule in both languages", (town) => {
    const ids = events.filter((event) => event.city_code === town).map((event) => event.id);
    expectRuleSentences(db, ids);
    for (const id of ids) {
      const { event, rule, sources } = must(eventDetail(db, id, "2027-01-01"));
      expect(sources.length, event.name_ja).toBeGreaterThan(0);
      for (const lang of ["ja", "en"] as const) {
        const words = [eventName(event, lang), whenText(event, lang), warningText(event, rule, lang) ?? ""].join(" ");
        expect(words, event.name_ja).not.toMatch(/undefined|null|NaN/);
      }
    }
  });

  it("puts every festival with a position on the map", () => {
    const { clusters, pins } = mapEvents(db, { west: 122, south: 20, east: 154, north: 46.5 }, 5, {});
    const placed = new Set(events.filter((event) => event.lat !== null).map((event) => event.id));
    expect(clusters.reduce((sum, cluster) => sum + cluster.total, 0) + pins.length).toBe(placed.size);
  });
});
