import { describe, expect, test } from "vitest";
import { countList } from "@/app/_data/list";
import { mapEventsFor } from "@/app/_data/map";
import { readAddress } from "@/components/list/address";
import { chosenMarker, countLabel, covers, labelOf, leaves, markerOf, ringOf, sizeOf } from "@/components/map/markers";
import { listAddress, rangeOf, readQuery, searchOf } from "@/components/map/period";
import { fromFile, isApproximate, type MapPoint, toFile } from "@/components/map/points";
import { boxOf, inBox, nearestPlace, startBox } from "@/components/map/view";

const point = (changed: Partial<MapPoint> = {}): MapPoint => ({
  id: 1,
  name: "稲爪神社 秋祭り",
  slug: "稲爪神社-秋祭り-明石市",
  when: "10月9日(土)",
  place: "明石市大蔵本町",
  type: "matsuri",
  state: "expected",
  motif: "general",
  tier: 0,
  position_precision: "point",
  lat: 34.65,
  lon: 135,
  ...changed,
});

const HOME = { name: "明石市", lat: 34.64, lon: 134.99 };

describe("the address of the map", () => {
  test("keeps only the values it knows", () => {
    expect(readQuery({ period: "month", type: "fireworks" })).toEqual({ period: "month", type: "fireworks" });
    expect(readQuery({ period: "year", type: ["matsuri"] })).toEqual({ period: undefined, type: undefined });
    expect(searchOf({ period: "all", type: "matsuri" })).toBe("?period=all&type=matsuri");
    expect(searchOf({})).toBe("");
    expect(readQuery({ tier: "silver" }).tier).toBe("silver");
    expect(readQuery({ tier: "platinum" }).tier).toBeUndefined();
    expect(searchOf({ period: "all", tier: "gold" })).toBe("?period=all&tier=gold");
    expect(listAddress("en", { period: "all", tier: "gold" })).toBe("/en/list?tier=gold");
  });

  test("reads a city or a prefecture, and keeps it in every link", () => {
    expect(readQuery({ period: "all", city: "28100" })).toMatchObject({ area: "28100" });
    expect(readQuery({ city: "28" }).area).toBe("28");
    expect(readQuery({ prefecture: "28" }).area).toBe("28");
    expect(readQuery({ city: "kobe" }).area).toBeUndefined();
    expect(searchOf({ period: "all", area: "28100" })).toBe("?period=all&city=28100");
    expect(listAddress("ja", { period: "month", type: "fireworks", area: "28" })).toBe(
      "/ja/list?when=month&type=fireworks&prefecture=28",
    );
    expect(listAddress("en", { period: "all" })).toBe("/en/list");
  });

  test("a month ends on its last day, and the weekend on Sunday", () => {
    expect(rangeOf("month", "2027-02-10")).toEqual({ from: "2027-02-10", to: "2027-02-28" });
    expect(rangeOf("month", "2027-12-31")).toEqual({ from: "2027-12-31", to: "2027-12-31" });
    expect(rangeOf("weekend", "2026-12-25")).toEqual({ from: "2026-12-26", to: "2026-12-27" });
    expect(rangeOf("all", "2026-12-25")).toEqual({ from: "2026-12-25" });
  });
});

describe("the events of the map", () => {
  const TODAY = "2027-07-01";

  test("are only those of the area, a city with its wards", () => {
    const all = mapEventsFor({ period: "all" }, "ja", TODAY);
    const tarumi = mapEventsFor({ period: "all", area: "28108" }, "ja", TODAY);
    expect(tarumi.total).toBeGreaterThan(0);
    expect(tarumi.total).toBeLessThan(all.total);
    expect(mapEventsFor({ period: "all", area: "28100" }, "ja", TODAY).total).toBe(all.total);
    expect(mapEventsFor({ period: "all", area: "28" }, "ja", TODAY).total).toBe(all.total);
    expect(mapEventsFor({ period: "all", area: "13" }, "ja", TODAY).total).toBe(0);
  });

  test.each([
    { period: "all" },
    { period: "month" },
    { period: "all", type: "fireworks" },
    { period: "all", area: "28106" },
    { period: "all", tier: "gold" },
    { period: "all", tier: "bronze", area: "28106" },
  ] as const)("the link to the list opens the number it says for %j", (query) => {
    const { events, rest } = mapEventsFor(query, "ja", TODAY, 1);
    const { searchParams } = new URL(listAddress("ja", query), "http://x");
    const { address } = readAddress(Object.fromEntries(searchParams), TODAY);
    expect(rest).toBe(Math.max(0, countList(address, TODAY) - events.length));
  });
});

test("the file of points leaves out unknown positions and comes back the same", () => {
  const file = toFile([point(), point({ id: 2, original: "x" }), { ...point({ id: 3 }), lat: null, lon: null }]);
  expect(fromFile(JSON.parse(JSON.stringify(file)))).toEqual([point(), point({ id: 2, original: "x" })]);
});

test("only a point or a venue counts as an exact position", () => {
  const known = (["point", "venue", "nearby", "town", "town_group"] as const).map((position_precision) =>
    isApproximate({ position_precision }),
  );
  expect(known).toEqual([false, false, true, true, true]);
});

const CLUSTER = {
  cluster: true,
  cluster_id: 7,
  point_count: 12,
  matsuri: 9,
  fireworks: 3,
  unsure: 4,
  rough: 0,
  tier: 0,
};

describe("markers", () => {
  test("events apart from each other make a cluster, events at one place make a pin with a number", () => {
    const apart = markerOf({ ...CLUSTER, west: 135, south: 34, east: 135.2, north: 34.5 }, [135.1, 34.2], "events");
    expect(apart).toMatchObject({ kind: "cluster", count: 12, matsuri: 9, id: null, lon: 135.1 });
    expect(labelOf(apart, new Map(), "ja")).toBe("12件のまとまり。祭り9、花火3");
    const together = markerOf({ ...CLUSTER, west: 135, south: 34, east: 135, north: 34 }, [135.1, 34.2], "events");
    expect(together).toMatchObject({ kind: "pin", count: 12, lon: 135, lat: 34 });
  });

  test("a single event keeps its name, its date and what is not certain", () => {
    const rough = point({ position_precision: "town" });
    const [leaf] = leaves([rough]).features;
    const marker = markerOf({ ...leaf?.properties }, [135, 34.65], "events");
    expect(marker).toMatchObject({ kind: "pin", id: 1, unconfirmed: true, approximate: true, type: "matsuri" });
    expect(covers(marker, rough)).toBe(true);
    expect(labelOf(marker, new Map([[1, rough]]), "ja")).toBe(
      "稲爪神社 秋祭り、10月9日(土)、日程は未確定、位置はおおよそ",
    );
  });
});

describe("the rank of a cluster", () => {
  test("a cluster shows a rank only when all of its events have one", () => {
    const apart = { ...CLUSTER, west: 135, south: 34, east: 135.2, north: 34.5, tier: 3 };
    expect(markerOf({ ...apart, lowest: 0 }, [135.1, 34.2], "events").tier).toBe(0);
    const ranked = markerOf({ ...apart, lowest: 1 }, [135.1, 34.2], "events");
    expect(ranked).toMatchObject({ kind: "cluster", tier: 3 });
    expect(labelOf(ranked, new Map(), "ja")).toBe("12件のまとまり。祭り9、花火3、ゴールド");
    expect(labelOf(ranked, new Map(), "en")).toMatch(/, Gold$/);
    expect(
      markerOf({ ...CLUSTER, west: 135, south: 34, east: 135, north: 34, tier: 2 }, [135, 34], "events").tier,
    ).toBe(2);
  });
});

describe("the chosen marker", () => {
  test("says what its events are", () => {
    expect(chosenMarker([])).toBeNull();
    expect(
      chosenMarker([
        point({ type: "fireworks" }),
        point({ id: 2, type: "fireworks", tier: 2 }),
        point({ id: 3, type: "fireworks", tier: 1 }),
      ]),
    ).toMatchObject({
      type: "fireworks",
      tier: 2,
      count: 3,
      id: null,
    });
  });
});

describe("the size of a marker", () => {
  test("clusters grow at 10 and 100, and English shortens thousands", () => {
    expect([2, 9, 10, 99, 100].map(sizeOf)).toEqual([36, 36, 44, 44, 56]);
    expect(countLabel(1290, "ja")).toBe("1,290");
    expect(countLabel(1290, "en")).toBe("1.2k");
  });

  test("the ring closes for one type and leaves two gaps for both", () => {
    const one = ringOf(44, 1);
    expect(one).toMatchObject({ matsuri: one.whole, fireworks: 0 });
    const both = ringOf(44, 0.75);
    expect(both.matsuri + both.fireworks + 6).toBeCloseTo(both.whole);
    expect(ringOf(56, 0.001).matsuri).toBeGreaterThan(0);
  });
});

describe("where the map starts", () => {
  const far = point({ id: 9, lat: 43, lon: 141.3 });

  test("around a saved place when something is near it, otherwise around everything", () => {
    expect(startBox([point(), far], [HOME, null, null])).toEqual([134.99, 34.64, 135, 34.65]);
    expect(startBox([point(), far], [{ name: "那覇市", lat: 26.2, lon: 127.7 }, null, null])).toEqual([
      135, 34.65, 141.3, 43,
    ]);
  });

  test("all of Japan when there is nothing to show", () => {
    expect(inBox(boxOf([]), HOME)).toBe(true);
    expect(inBox(boxOf([]), { lat: 0, lon: 0 })).toBe(false);
  });

  test("the distance is from the closest saved place", () => {
    const places = [{ name: "札幌市", lat: 43.06, lon: 141.35 }, null, HOME];
    expect(nearestPlace(point(), places)).toMatchObject({ slot: 2, name: "明石市" });
    expect(nearestPlace({ lat: null, lon: null }, places)).toBeNull();
  });
});
