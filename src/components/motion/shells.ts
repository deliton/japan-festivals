import { FOX_SHELL } from "./fox-shell";
import { INK } from "./ink";
import { clamp, hash, mix, smooth, TAU, type Rgb } from "./maths";

export type ShellKind = "kiku" | "botan" | "yanagi" | "yashi" | "senrin" | "kitsune";

export interface ShellPlan {
  radius: number;
  seed: number;
  outer: Rgb;
  core: Rgb;
}

export interface Spark {
  x: number;
  y: number;
  z: number;
  life: number;
  delay: number;
  width: number;
  group: number;
}

export interface Shell {
  sparks: Spark[];
  drag: number;
  gravity: number;
  trail: number;
  life: number;
  fades: { from: Rgb; to: Rgb }[];
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const count = (plan: ShellPlan, full: number) => Math.max(12, Math.round(full * clamp(plan.radius / 60, 0.3, 1)));
const steady = (ink: Rgb) => ({ from: ink, to: ink });

function sphere(total: number, seed: number, jitter: number): Spark[] {
  const spin = hash(seed, 1) * TAU;
  const tilt = (hash(seed, 2) - 0.5) * 1.4;
  return Array.from({ length: total }, (_, i) => {
    const height = 1 - (2 * (i + 0.5)) / total;
    const ring = Math.sqrt(1 - height * height);
    const angle = GOLDEN * i + spin + (hash(seed, i * 7 + 11) - 0.5) * 0.34;
    const speed = 1 - jitter * hash(seed, i * 7 + 12);
    const across = Math.cos(angle) * ring;
    const z = Math.sin(angle) * ring;
    return {
      x: (across * Math.cos(tilt) - height * Math.sin(tilt)) * speed,
      y: (across * Math.sin(tilt) + height * Math.cos(tilt)) * speed,
      z,
      life: 1 - 0.34 * hash(seed, i * 7 + 13),
      delay: 0,
      width: 1 + 0.22 * z,
      group: 0,
    };
  });
}

const heart = (total: number, seed: number, jitter: number, size: number, life: number) =>
  sphere(total, seed + 5, jitter).map((s) => ({
    ...s,
    x: s.x * size,
    y: s.y * size,
    width: s.width * 0.8,
    life: s.life * life,
    group: 1,
  }));

const kiku = (plan: ShellPlan): Shell => ({
  sparks: [...sphere(count(plan, 96), plan.seed, 0.36), ...heart(count(plan, 26), plan.seed, 0.3, 0.44, 0.82)],
  drag: 3.1,
  gravity: 26,
  trail: 0.42,
  life: 2.1,
  fades: [{ from: plan.outer, to: mix(plan.outer, INK.ember, 0.55) }, steady(plan.core)],
});

const botan = (plan: ShellPlan): Shell => ({
  sparks: [...sphere(count(plan, 76), plan.seed, 0.3), ...heart(count(plan, 22), plan.seed, 0.24, 0.42, 0.86)],
  drag: 3.6,
  gravity: 20,
  trail: 0.11,
  life: 1.8,
  fades: [{ from: plan.outer, to: mix(plan.outer, INK.cream, 0.35) }, steady(plan.core)],
});

const yanagi = (plan: ShellPlan): Shell => ({
  sparks: sphere(count(plan, 58), plan.seed, 0.34).map((s, i) => ({
    ...s,
    y: s.y * 0.82 - 0.16,
    life: 1 - 0.28 * hash(plan.seed, i + 900),
    width: s.width * 0.82,
  })),
  drag: 1.75,
  gravity: 50,
  trail: 0.95,
  life: 3.5,
  fades: [{ from: plan.outer, to: mix(plan.outer, INK.ember, 0.62) }],
});

function arm(seed: number, i: number): Spark {
  const angle = (i + 1.9 * (hash(seed, i + 40) - 0.5)) * (TAU / 19) + hash(seed, 3) * TAU;
  const speed = 0.4 + 0.66 * hash(seed, i + 60);
  return {
    x: Math.cos(angle) * speed,
    y: Math.sin(angle) * speed * 0.86 - 0.3,
    z: hash(seed, i + 80) - 0.3,
    life: 1 - 0.25 * hash(seed, i + 90),
    delay: 0,
    width: 0.62 + 0.5 * hash(seed, i + 95),
    group: 0,
  };
}

const yashi = (plan: ShellPlan): Shell => ({
  sparks: Array.from({ length: 19 }, (_, i) => arm(plan.seed, i)),
  drag: 1.9,
  gravity: 74,
  trail: 1.25,
  life: 2.6,
  fades: [{ from: plan.outer, to: mix(plan.outer, INK.ember, 0.4) }, steady(plan.core)],
});

const senrin = (plan: ShellPlan): Shell => ({
  sparks: sphere(count(plan, 24), plan.seed, 0.5).map((s, i) => ({
    ...s,
    delay: 0.5 + 0.62 * hash(plan.seed, i + 300),
    width: 0.7,
    group: i % 3,
  })),
  drag: 2.9,
  gravity: 16,
  trail: 0.2,
  life: 2.2,
  fades: [steady(plan.outer), steady(plan.core), { from: INK.cream, to: INK.sky }],
});

const kitsune = ({ seed, outer, core }: ShellPlan): Shell => ({
  sparks: FOX_SHELL.map(([x, y, group], i) => ({
    x: x * (0.985 + 0.03 * hash(seed, i)),
    y: y * (0.985 + 0.03 * hash(seed, i + 200)),
    z: 0.1,
    life: 1 - 0.24 * hash(seed, i + 400),
    delay: 0,
    width: group === 3 ? 1.15 : 1,
    group,
  })),
  drag: 3.4,
  gravity: 8,
  trail: 0.12,
  life: 3.5,
  fades: [
    { from: INK.cream, to: INK.sky },
    { from: outer, to: mix(outer, INK.ember, 0.4) },
    steady(core),
    steady(INK.cream),
  ],
});

const MAKERS: Record<ShellKind, (plan: ShellPlan) => Shell> = { kiku, botan, yanagi, yashi, senrin, kitsune };

export const makeShell = (kind: ShellKind, plan: ShellPlan) => MAKERS[kind](plan);

export const reachOf = (shell: Shell, age: number) => 1 - Math.exp(-shell.drag * age);

export const fallOf = (shell: Shell, scale: number, age: number) =>
  ((shell.gravity * scale) / shell.drag) * (age - reachOf(shell, age) / shell.drag);

export function paletteOf(shell: Shell, age: number): Rgb[] {
  const k = age / shell.life;
  return shell.fades.map(({ from, to }) =>
    k < 0.09 ? mix(INK.cream, from, smooth(0.02, 0.09, k)) : mix(from, to, smooth(0.42, 0.95, k)),
  );
}
