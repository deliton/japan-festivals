import { describe, expect, it } from "vitest";
import { combine, endsAt, launch, lightOf, opensAt, type Launch } from "../src/components/motion/launch";
import { hash, pick } from "../src/components/motion/maths";
import { cover } from "../src/components/motion/player";
import { COLOURS } from "../src/components/motion/show";
import { SKIES, skyShow, type Sky } from "../src/components/motion/skies";

const shell = (opens: number, radius = 60): Launch =>
  launch({ kind: "kiku", opens, spot: { x: 100, y: 100, radius }, floor: 290, seed: 7, colours: COLOURS.coral });

const everySky: [string, Sky][] = Object.entries(SKIES);

function tenMinutes(sky: Sky): Launch[] {
  const show = skyShow(sky.stage);
  const found = new Map<number, Launch>();
  for (let t = 0; t < 600; t += 5) for (const l of show.at(t)) found.set(opensAt(l), l);
  return [...found.values()].toSorted((a, b) => opensAt(a) - opensAt(b));
}

describe("random numbers", () => {
  it("match the ones the iPhone app computes", () => {
    const seen = [hash(0), hash(7, 11), hash(43, 404)].map((v) => v.toFixed(6));
    expect(seen).toEqual(["0.724442", "0.358204", "0.571049"]);
  });
});

describe("a shell", () => {
  it("opens when it was ordered to", () => {
    expect(opensAt(shell(3))).toBeCloseTo(3, 9);
  });

  it("is dark before it opens and after it ends, and brightest soon after it opens", () => {
    const l = shell(3);
    const at = (t: number) => lightOf(l, t).strength;
    expect(at(2.99)).toBe(0);
    expect(at(3.01 + l.shell.life)).toBe(0);
    expect(at(3.12)).toBeGreaterThan(at(3.6));
    expect(at(3.6)).toBeGreaterThan(at(4.6));
  });

  it("never spreads its sparks evenly, so it cannot read as sun rays", () => {
    const sparks = shell(3).shell.sparks.filter((s) => s.group === 0);
    const angles = sparks.map((s) => Math.atan2(s.y, s.x)).toSorted((a, b) => a - b);
    const gaps = angles.slice(1).map((a, i) => a - pick(angles, i));
    const reaches = sparks.map((s) => Math.hypot(s.x, s.y));
    expect(Math.max(...gaps)).toBeGreaterThan((2.5 * gaps.reduce((a, b) => a + b, 0)) / gaps.length);
    expect(Math.min(...reaches)).toBeLessThan(0.35 * Math.max(...reaches));
  });

  it("mixes its light with another by strength", () => {
    const light = combine([
      { x: 0, y: 0, colour: [0, 0, 0], strength: 0.1 },
      { x: 100, y: 0, colour: [200, 0, 0], strength: 0.3 },
    ]);
    expect(light.x).toBeCloseTo(75, 6);
    expect(light.colour[0]).toBeCloseTo(150, 6);
  });
});

describe.each(everySky)("the show of the %s page", (_, sky) => {
  const launches = tenMinutes(sky);

  it("keeps at least 0.6 s between two openings for ten minutes", () => {
    const opens = launches.map(opensAt);
    const gaps = opens.slice(1).map((v, i) => v - pick(opens, i));
    expect(opens.length).toBeGreaterThan(180);
    expect(Math.min(...gaps)).toBeGreaterThan(0.6);
  });

  it("never leaves the sky empty for more than three seconds", () => {
    const waits = launches.slice(1).map((l, i) => l.at - endsAt(pick(launches, i)));
    expect(Math.max(...waits)).toBeLessThan(3);
  });
});

describe("the frame", () => {
  it("covers the box from the same corner as the drawing behind it", () => {
    expect(cover([1600, 480], [1280, 360], "100% 100%")).toEqual({ scale: 0.8, x: 0, y: -24 });
    expect(cover([1600, 1000], [390, 384], "98% 100%").x).toBeCloseTo((390 - 614.4) * 0.98, 6);
  });
});
