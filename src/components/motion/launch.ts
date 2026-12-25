import { INK } from "./ink";
import { clamp, hash, smooth, type Rgb } from "./maths";
import { makeShell, type Shell, type ShellKind } from "./shells";

export type Colours = readonly [Rgb, Rgb];

export interface Spot {
  x: number;
  y: number;
  radius: number;
}

export interface Launch extends Spot {
  at: number;
  kind: ShellKind;
  from: readonly [number, number];
  rise: number;
  seed: number;
  outer: Rgb;
  core: Rgb;
  shell: Shell;
  companions: boolean;
}

export interface Light {
  x: number;
  y: number;
  colour: Rgb;
  strength: number;
}

export interface Order {
  kind: ShellKind;
  opens: number;
  spot: Spot;
  floor: number;
  seed: number;
  colours: Colours;
}

const PAUSE = 0.08;
const DARK: Light = { x: 0, y: 0, colour: INK.cream, strength: 0 };

export const opensAt = (l: Launch) => l.at + l.rise + PAUSE;
export const endsAt = (l: Launch) => opensAt(l) + l.shell.life + 2.6;

export function launch({ kind, opens, spot, floor, seed, colours: [outer, core] }: Order): Launch {
  const rise = 0.75 + 0.5 * Math.min(1, (floor - spot.y) / 170);
  return {
    ...spot,
    kind,
    rise,
    seed,
    outer,
    core,
    at: opens - rise - PAUSE,
    from: [spot.x + (hash(seed, 4) - 0.5) * 14, floor],
    shell: makeShell(kind, { radius: spot.radius, seed, outer, core }),
    companions: kind === "yanagi",
  };
}

export function lightOf(l: Launch, t: number): Light {
  const age = t - opensAt(l);
  const { life } = l.shell;
  if (age < 0 || age >= life) return { ...DARK, x: l.x, y: l.y };
  const flash = smooth(0, 0.1, age) * Math.exp(-age * 2.6);
  const linger = 0.34 * smooth(0.05, 0.4, age) * (1 - smooth(life * 0.45, life, age));
  return { x: l.x, y: l.y, colour: l.outer, strength: (flash * 0.8 + linger) * clamp(l.radius / 60, 0.2, 1.1) };
}

export function combine(lights: readonly Light[]): Light {
  const total = lights.reduce((sum, l) => sum + l.strength, 0);
  if (total < 0.001) return DARK;
  const blend = (pick: (l: Light) => number) => lights.reduce((sum, l) => sum + (pick(l) * l.strength) / total, 0);
  return {
    x: blend((l) => l.x),
    y: blend((l) => l.y),
    colour: [blend((l) => l.colour[0]), blend((l) => l.colour[1]), blend((l) => l.colour[2])],
    strength: Math.min(1, total),
  };
}
