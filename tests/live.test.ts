import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { mapEvents } from "@/lib/map";
import { must } from "@/lib/must";
import { eventDetail, listEvents } from "@/lib/queries";
import { eventName, warningText, whenText } from "@/lib/text";
import { expectRuleSentences } from "./expectations";

const db = openDatabase("db/yoibi.sqlite");
const WHOLE_CATALOGUE_MS = 30_000;
const events = listEvents(db, {}, 100_000).items;

describe("the data in this repository", () => {
  it(
    "gives every festival a page with a name and a date in both languages",
    () => {
      expect(events.length).toBeGreaterThan(0);
      for (const { id } of events) {
        const { event, rule, sources } = must(eventDetail(db, id, "2027-01-01"));
        expect(sources.length, event.name_ja).toBeGreaterThan(0);
        for (const lang of ["ja", "en"] as const) {
          const words = [eventName(event, lang), whenText(event, lang), warningText(event, rule, lang) ?? ""].join(" ");
          expect(words, event.name_ja).not.toMatch(/undefined|null|NaN/);
        }
      }
    },
    WHOLE_CATALOGUE_MS,
  );

  it(
    "has a sentence for every rule",
    () => {
      expectRuleSentences(db);
    },
    WHOLE_CATALOGUE_MS,
  );

  it("puts every festival with a position on the map", () => {
    const { clusters, pins } = mapEvents(db, { west: 122, south: 20, east: 154, north: 46.5 }, 5, {});
    const placed = new Set(events.filter((event) => event.lat !== null).map((event) => event.id));
    expect(clusters.reduce((sum, cluster) => sum + cluster.total, 0) + pins.length).toBe(placed.size);
  });
});
