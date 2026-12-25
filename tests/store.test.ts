import { beforeEach, expect, it, vi } from "vitest";

const JA = "現在地";

class Box {
  held = new Map<string, string>();
  getItem = (key: string) => this.held.get(key) ?? null;
  setItem = (key: string, value: string) => void this.held.set(key, value);
  removeItem = (key: string) => void this.held.delete(key);
}

const localStorage = new Box();
const sessionStorage = new Box();

beforeEach(() => {
  vi.resetModules();
  localStorage.held.clear();
  sessionStorage.held.clear();
  vi.stubGlobal("window", { localStorage, sessionStorage });
  vi.stubGlobal("document", { documentElement: { lang: "en" } });
});

const store = () => import("@/components/places/store");

it("keeps a position for the visit and leaves the saved places alone", async () => {
  const { savePlace, visitFrom } = await store();
  savePlace(0, { name: "Akashi, Hyogo", lat: 34.65, lon: 135 });
  const before = localStorage.getItem("yoibi.places");
  visitFrom({ lat: 34.7, lon: 135.2 });
  expect(localStorage.getItem("yoibi.places")).toBe(before);
  expect(sessionStorage.getItem("yoibi.here")).toBe('{"lat":34.7,"lon":135.2}');
  savePlace(1, { name: "Kobe, Hyogo", lat: 34.7, lon: 135.1 });
  expect(sessionStorage.getItem("yoibi.here")).toBeNull();
});

it("names a saved current location in the language of the page", async () => {
  localStorage.setItem("yoibi.places", JSON.stringify([{ name: JA, lat: 34.7, lon: 135.2 }, { name: 1 }]));
  const { readPlaces } = await store();
  expect(readPlaces()).toEqual([{ name: "Current location", lat: 34.7, lon: 135.2 }, null, null]);
});
