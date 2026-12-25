import { INK } from "./ink";
import type { Launch } from "./launch";
import { easeOut, hash, lerp, pick, smooth, TAU, type Rgb } from "./maths";
import type { Point, Strokes } from "./strokes";

export interface Flower {
  centre: Point;
  radius: number;
  seed: number;
  ink: Rgb;
}

export function drawFlower(strokes: Strokes, { centre: [x, y], radius, seed, ink }: Flower, progress: number) {
  const spread = easeOut(progress);
  const drop = progress * progress * radius * 0.35;
  for (let i = 0; i < 9; i++) {
    const angle = (i + hash(seed, i) * 0.8) * (TAU / 9);
    const reach = radius * (0.55 + 0.45 * hash(seed, i + 20)) * spread;
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach;
    const line: Point[] = [
      [x + dx, y + dy + drop],
      [x + dx * 0.72, y + dy * 0.72 + drop * 0.6],
    ];
    strokes.streak(line, 1.9 * (1 - progress * 0.55), ink, 1 - smooth(0.55, 1, progress));
  }
}

function pointOf(l: Launch, u: number): Point {
  const climb = easeOut(u, 2.3);
  const sway = Math.sin(u * 13 + l.seed) * 1.6 * (1 - u) + Math.sin(u * 3.1 + l.seed) * 3 * (1 - u) * u;
  return [lerp(l.from[0], l.x, climb) + sway, lerp(l.from[1], l.y, climb)];
}

function drawHead(strokes: Strokes, l: Launch, u: number) {
  if (u >= 1) return;
  const points = Array.from({ length: 9 }, (_, i) => pointOf(l, Math.max(0, u - i * 0.026)));
  const fade = 1 - smooth(0.86, 1, u) * 0.75;
  strokes.streak(points, 2.6 * lerp(1, 0.6, u), INK.gold, 0.9 * fade);
  strokes.dot(pick(points, 0), 1.5, INK.cream, fade);
}

function drawCinder(strokes: Strokes, l: Launch, i: number, age: number) {
  const born = ((i + hash(l.seed, i + 500)) / 26) * 0.92;
  const own = age - born * l.rise;
  const spent = own / (0.32 + 0.36 * hash(l.seed, i + 540));
  if (spent < 0 || spent > 1) return;
  const [x, y] = pointOf(l, born);
  const drift = (hash(l.seed, i + 580) - 0.5) * 13 * (1 - Math.exp(-4 * own));
  strokes.dot(
    [x + drift, y + 24 * own * own + 5 * own],
    1.05 * (1 - spent * 0.7),
    i % 3 ? INK.gold : l.outer,
    (1 - spent) * 0.85,
  );
}

function drawCompanion(strokes: Strokes, l: Launch, i: number, age: number) {
  const born = 0.42 + i * 0.17;
  const progress = (age - born * l.rise) / 0.6;
  if (progress < 0 || progress > 1) return;
  const [x, y] = pointOf(l, born);
  drawFlower(
    strokes,
    { centre: [x + (i % 2 ? 7 : -7), y], radius: 7, seed: l.seed + i * 31, ink: INK.cream },
    progress,
  );
}

export function drawRocket(strokes: Strokes, l: Launch, age: number) {
  if (age < 0 || age > l.rise + 0.7) return;
  drawHead(strokes, l, age / l.rise);
  for (let i = 0; i < 26; i++) drawCinder(strokes, l, i, age);
  for (let i = 0; i < (l.companions ? 3 : 0); i++) drawCompanion(strokes, l, i, age);
}
