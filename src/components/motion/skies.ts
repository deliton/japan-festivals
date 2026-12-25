import { launch, type Colours, type Launch, type Spot } from "./launch";
import { hash } from "./maths";
import type { ShellKind } from "./shells";
import { COLOURS, Show, type Rhythm, type Stage } from "./show";

export type SkyName = "home" | "app";

export interface Sky {
  size: readonly [width: number, height: number];
  unit: number;
  ground: number;
  stage: Stage;
  opening: readonly Cue[];
  rhythm: Rhythm;
}

type Cue = readonly [kind: ShellKind, opens: number, spot: number, colours: Colours];

const APP_OPENING: readonly Cue[] = [
  ["kiku", 1.9, 0, COLOURS.coral],
  ["botan", 2.9, 1, COLOURS.sky],
  ["senrin", 3.7, 2, COLOURS.gold],
  ["yanagi", 7, 0, COLOURS.willow],
  ["kiku", 8.1, 1, COLOURS.pink],
  ["kitsune", 11.6, 0, COLOURS.coral],
];

const HOME_OPENING: readonly Cue[] = [
  ["kiku", 1.5, 0, COLOURS.coral],
  ["botan", 2.2, 1, COLOURS.sky],
  ["kiku", 3.1, 2, COLOURS.gold],
  ["yanagi", 5.2, 0, COLOURS.willow],
  ["kiku", 6.3, 1, COLOURS.pink],
  ["senrin", 7.6, 2, COLOURS.sky],
];

const STARS = 80;

function scaled(unit: number, floor: number, spots: readonly (readonly [number, number, number])[]): Stage {
  return {
    floor: floor / unit,
    spots: spots.map(([x, y, radius]) => ({ x: x / unit, y: y / unit, radius: radius / unit })),
  };
}

export const SKIES: Record<SkyName, Sky> = {
  home: {
    size: [1600, 480],
    unit: 5,
    ground: 380 / 5,
    stage: scaled(5, 400, [
      [1080, 205, 185],
      [1420, 175, 145],
      [750, 190, 130],
    ]),
    opening: HOME_OPENING,
    rhythm: { from: 8.6, launches: 7, rest: 2.1 },
  },
  app: {
    size: [1600, 1000],
    unit: 2.6,
    ground: 560 / 2.6,
    stage: scaled(2.6, 640, [
      [970, 226, 206],
      [1300, 192, 156],
      [1150, 392, 92],
    ]),
    opening: APP_OPENING,
    rhythm: { from: 14.5, launches: 5, rest: 3.1 },
  },
};

function cued(stage: Stage, [kind, opens, index, colours]: Cue, order: number): Launch[] {
  const spot: Spot | undefined = stage.spots[index];
  return spot ? [launch({ kind, opens, spot, floor: stage.floor, seed: 7 + order * 12, colours })] : [];
}

export function stageBelow({ stage, ground }: Sky, top: number): Stage {
  const room = Math.max(0, ground - top) * 0.44;
  return {
    floor: stage.floor,
    spots: stage.spots.map((spot) => {
      const radius = Math.min(spot.radius, Math.max(room, spot.radius * 0.42));
      return { x: spot.x, y: Math.max(spot.y, top + radius * 1.12), radius };
    }),
  };
}

export function skyShow({ opening, rhythm }: Sky, stage: Stage): Show {
  return new Show(
    stage,
    opening.flatMap((cue, order) => cued(stage, cue, order)),
    rhythm,
  );
}

export interface Star {
  x: number;
  y: number;
  radius: number;
  pace: number;
}

export function starsOf({ size: [width], unit, stage }: Sky): Star[] {
  return Array.from({ length: STARS }, (_, i) => ({
    x: (hash(i, 51) * width) / unit,
    y: hash(i, 52) * stage.floor * 0.92,
    radius: (1 + 1.1 * hash(i, 53)) / unit,
    pace: 0.35 + 0.5 * hash(i, 54),
  }));
}
