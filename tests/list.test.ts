import { describe, expect, it } from "vitest";
import { countList, coveredAreas, searchList } from "@/app/_data/list";
import {
  changed,
  hrefOf,
  isNarrow,
  queryOf,
  type RawAddress,
  readAddress,
  showsUndated,
  sortOf,
} from "@/components/list/address";
import { conditionsOf } from "@/components/list/describe";
import { coversMonth, rangeOf, whenOf } from "@/components/list/when";

const TODAY = "2026-12-25";
const AKASHI = "34.65,134.99";
const SANNOMIYA = "34.69,135.19";
const read = (raw: RawAddress) => readAddress(raw, TODAY);
const find = (raw: RawAddress) => searchList(read(raw).address, TODAY);
const withUndated = (raw: RawAddress) => showsUndated(read(raw).address, TODAY);
const countIn = (city: string) => countList(read({ city }).address, TODAY);
describe("reading the address", () => {
  it("has nothing to say about a plain address", () => {
    const { address, ignored, filtered } = read({ utm_source: "x" });
    expect({ ignored, filtered }).toEqual({ ignored: [], filtered: false });
    expect(sortOf(address)).toBe("date");
    expect(hrefOf("ja", address)).toBe("/ja/list");
  });

  it("keeps every value it understands", () => {
    const query =
      `q=盆踊り&from=2027-08-01&to=2027-08-31&type=fireworks&scale=neighbourhood,regional&platinum=1&state=confirmed` +
      `&undated=0&city=28108&near=${AKASHI};${SANNOMIYA}&radius_km=30&sort=distance&offset=24&page=2`;
    const { address, ignored } = read(Object.fromEntries(new URLSearchParams(query)));
    expect(ignored).toEqual([]);
    expect(decodeURIComponent(queryOf(address))).toBe(query);
  });

  it("reads what a plain form sends", () => {
    const { address, ignored } = read({
      q: "",
      type: ["matsuri", "fireworks"],
      when: "weekend",
      from: "",
      to: "",
      near: [AKASHI, SANNOMIYA],
      radius_km: "",
      city: "28",
      scale: ["neighbourhood", "regional", "national"],
      state: ["confirmed,expected,month_only,cancelled", "uncertain"],
      sort: "best",
    });
    expect(ignored).toEqual([]);
    expect(queryOf(address)).toBe(`from=2026-12-26&to=2026-12-27&prefecture=28&near=${AKASHI};${SANNOMIYA}`);
  });
});

describe("values that cannot be read", () => {
  it.each([
    [{ from: "nonsense" }, ["from"]],
    [{ from: "2027-02-30" }, ["from"]],
    [{ from: "2027-05-02", to: "2027-05-01" }, ["to"]],
    [{ type: "concert" }, ["type"]],
    [{ near: "91,135" }, ["near"]],
    [{ near: "1,2;3,4;5,6;7,8" }, ["near"]],
    [{ sort: "distance" }, ["sort"]],
    [{ prefecture: "48" }, ["prefecture"]],
    [{ prefecture: "27", city: "28108" }, ["city"]],
    [{ offset: "1.5", page: "99" }, ["offset", "page"]],
  ])("ignores %j and says so", (raw, names) => {
    const { ignored, filtered } = read(raw);
    expect(ignored).toEqual(names);
    expect(filtered).toBe(true);
  });

  it("keeps the good part of a list and rounds places", () => {
    const { address, ignored } = read({ type: "fireworks,concert", near: "34.64999,134.98765" });
    expect(address).toMatchObject({ type: "fireworks", near: ["34.65,134.99"] });
    expect(ignored).toEqual(["type"]);
  });
});

describe("changing the address", () => {
  it("goes back to the first page when a filter changes, and drops what needs places", () => {
    const { address } = read({ near: AKASHI, radius_km: "30", sort: "distance", page: "3" });
    expect(queryOf(changed(address, { type: "fireworks" }))).toBe(
      `type=fireworks&near=${AKASHI}&radius_km=30&sort=distance`,
    );
    expect(queryOf(changed(address, { near: [] }))).toBe("");
  });

  it("knows which filters are narrow", () => {
    expect(
      [{}, { type: "fireworks" }, { prefecture: "28" }, { from: "2027-01-01" }].map((raw) =>
        isNarrow(read(raw).address),
      ),
    ).toEqual([false, false, false, false]);
    expect([{ q: "祭" }, { city: "28108" }, { when: "today" }].map((raw) => isNarrow(read(raw).address))).toEqual([
      true,
      true,
      true,
    ]);
  });
});

describe("events with only a month", () => {
  it("stay in the rest of the running month, but not in a weekend of it", () => {
    const today = "2027-10-02";
    expect(coversMonth({ from: today, to: "2027-10-31" }, today)).toBe(true);
    expect(coversMonth({ from: today, to: "2027-10-03" }, today)).toBe(false);
    expect(coversMonth({ from: "2027-10-03", to: "2027-10-31" }, today)).toBe(false);
    expect(coversMonth({ from: "2026-10-31", to: "2026-11-01" }, "2026-10-31")).toBe(false);
    expect(coversMonth({ from: "2027-10-30", to: "2027-10-31" }, "2027-10-30")).toBe(false);
  });

  it("belong to ranges with a whole month in them", () => {
    expect(coversMonth({ from: "2027-10-01", to: "2027-10-31" }, "2027-01-10")).toBe(true);
    expect(coversMonth({ from: "2027-01-15", to: "2027-02-28" }, "2027-01-10")).toBe(true);
    expect(coversMonth({ from: "2027-01-15", to: "2027-02-27" }, "2027-01-10")).toBe(false);
    expect(coversMonth({ from: "2027-10-01", to: "2027-10-30" }, "2027-01-10")).toBe(false);
    expect([{}, { from: "2027-10-09" }, { to: "2027-01-31" }].map(withUndated)).toEqual([true, true, true]);
    expect([{ when: "today" }, { when: "weekend" }, { to: "2027-01-30" }].map(withUndated)).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("come back when the address asks for them, until the dates change", () => {
    const { address } = read({ from: "2027-10-10", to: "2027-10-10", undated: "1" });
    expect(showsUndated(address, TODAY)).toBe(true);
    expect(queryOf(address)).toBe("from=2027-10-10&to=2027-10-10&undated=1");
    expect(queryOf(changed(address, { type: "fireworks" }))).toContain("undated=1");
    expect(queryOf(changed(address, { to: "2027-10-11" }))).toBe("from=2027-10-10&to=2027-10-11");
    expect(queryOf(read({ from: "2027-10-10", to: "2027-10-10", undated: "0" }).address)).not.toContain("undated");
  });

  it("are not counted on a single day", () => {
    const day = { from: "2027-10-10", to: "2027-10-10" };
    expect(find(day).events.every((event) => event.start_date)).toBe(true);
    expect(find({ ...day, undated: "1" }).total).toBe(find(day).total + 1);
  });
});

describe("the choices of when", () => {
  it("ends the month on its last day", () => {
    expect(rangeOf("month", "2028-02-10")).toEqual({ from: "2028-02-10", to: "2028-02-29" });
    expect(rangeOf("month", "2026-12-25").to).toBe("2026-12-31");
  });

  it("recognises a range it offers", () => {
    for (const when of ["any", "today", "weekend", "month"] as const)
      expect(whenOf(rangeOf(when, TODAY), TODAY)).toBe(when);
    expect(whenOf({ from: "2027-01-01" }, TODAY)).toBe("dates");
  });
});

describe("the list", () => {
  it("counts a city with all its wards", () => {
    const cities = coveredAreas().flatMap((area) => area.cities);
    const wards = cities.filter(({ name_ja: name }) => /^神戸市.+区$/.test(name)).map(({ code }) => countIn(code));
    expect(cities).toContainEqual({ code: "28100", name_ja: "神戸市", name_en: "Kobe" });
    expect(countIn("28100")).toBe(wards.reduce((sum, total) => sum + total, 0));
  });

  it("shows more pages below the first one", () => {
    const first = find({});
    const second = find({ page: "2" });
    expect(first.more).toBe(true);
    expect(first.events).toHaveLength(24);
    expect(second.events.slice(0, 24)).toEqual(first.events);
    expect(find({ offset: "24" }).events.slice(0, 2)).toEqual(second.events.slice(24, 26));
  });

  it("cuts by distance only when asked", () => {
    expect(find({ near: "35.68,139.76" }).total).toBe(find({}).total);
    expect(find({ near: AKASHI, radius_km: "5" }).events.every((item) => (item.distance_km ?? 99) <= 5)).toBe(true);
    expect(find({ near: AKASHI, radius_km: "5" }).total).toBeLessThan(find({}).total);
  });

  it("names each condition with a way to drop it", () => {
    const { address } = read({ q: "盆", type: "fireworks", city: "28108" });
    const conditions = conditionsOf(address, "ja", coveredAreas());
    expect(conditions.map((condition) => condition.label)).toEqual(["「盆」", "神戸市垂水区", "花火"]);
    const dropped = conditions.reduce((rest, { without }) => changed(rest, without), address);
    expect(queryOf(dropped)).toBe("");
  });
});
