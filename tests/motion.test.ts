import { describe, expect, it } from "vitest";
import { Bloom } from "../src/components/motion/bloom";
import { combine, launch, lightOf, opensAt, type Launch } from "../src/components/motion/launch";
import { hash, pick } from "../src/components/motion/maths";
import { cover } from "../src/components/motion/player";
import { COLOURS } from "../src/components/motion/show";
import type { ShellKind } from "../src/components/motion/shells";
import { SKIES, skyShow, stageBelow, type Sky } from "../src/components/motion/skies";
import { Strokes, type Point } from "../src/components/motion/strokes";

const shell = (opens: number, radius = 60): Launch =>
  launch({ kind: "kiku", opens, spot: { x: 100, y: 100, radius }, floor: 290, seed: 7, colours: COLOURS.coral });

const everySky: [string, Sky][] = Object.entries(SKIES);

function tenMinutes(sky: Sky): Launch[] {
  const show = skyShow(sky, sky.stage);
  const found = new Set<Launch>(show.opening);
  for (let t = 0; t < 600; t += 5) for (const l of show.at(t)) found.add(l);
  return [...found].toSorted((a, b) => opensAt(a) - opensAt(b));
}

class Recorder extends Strokes {
  readonly lengths: number[] = [];

  override dot() {
    this.lengths.push(0);
  }

  override streak(points: readonly Point[], width: number) {
    const [head, tail] = [pick(points, 0), pick(points, points.length - 1)];
    this.lengths.push(Math.hypot(head[0] - tail[0], head[1] - tail[1]) / width);
  }
}

function streaksOf(kind: ShellKind, seed: number, age: number): number[] {
  const spot = { x: 100, y: 100, radius: 70 };
  const strokes = new Recorder();
  new Bloom(strokes, launch({ kind, opens: 3, spot, floor: 290, seed, colours: COLOURS.coral }), age).draw();
  return strokes.lengths;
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

  it.each(["kiku", "botan", "senrin", "kitsune"] as const)("of kind %s opens as dots, never as rays", (kind) => {
    for (const seed of [1, 7, 19, 43, 88, 200, 512]) {
      for (const age of [0.05, 0.1, 0.15, 0.2]) expect(Math.max(...streaksOf(kind, seed, age))).toBeLessThan(3.5);
    }
  });

  it.each(["kiku", "yanagi", "yashi"] as const)("of kind %s spreads its sparks unevenly", (kind) => {
    const spot = { x: 0, y: 0, radius: 70 };
    for (const seed of [1, 7, 19, 43, 88, 200, 512]) {
      const { sparks } = launch({ kind, opens: 3, spot, floor: 290, seed, colours: COLOURS.coral }).shell;
      const reaches = sparks.filter((s) => s.group === 0).map((s) => Math.hypot(s.x, s.y));
      expect(Math.min(...reaches)).toBeLessThan(0.5 * Math.max(...reaches));
    }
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

  it("never leaves the sky without a spark or a rocket for more than four seconds", () => {
    const waits = launches.slice(1).map((l, i) => {
      const before = pick(launches, i);
      return l.at - opensAt(before) - before.shell.life;
    });
    expect(Math.max(...waits)).toBeLessThan(4);
  });

  it("shows every rocket from the moment it leaves the ground", () => {
    const show = skyShow(sky, sky.stage);
    for (const l of launches) expect(show.at(l.at + 0.001).some((o) => opensAt(o) === opensAt(l))).toBe(true);
  });

  it("opens inside the frame when the top of the sky is cut", () => {
    for (const top of [0, 60, 120, 160].filter((v) => v < sky.ground * 0.8)) {
      for (const spot of stageBelow(sky, top).spots) expect(spot.y - spot.radius).toBeGreaterThanOrEqual(top);
    }
  });
});

describe("the frame", () => {
  it("covers the box from the same corner as the drawing behind it", () => {
    expect(cover([1600, 480], [1280, 360], "100% 100%")).toEqual({ scale: 0.8, x: 0, y: -24 });
    expect(cover([1600, 1000], [390, 384], "98% 100%").x).toBeCloseTo((390 - 614.4) * 0.98, 6);
  });
});
