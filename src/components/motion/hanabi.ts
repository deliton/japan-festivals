import { Bloom, WIND } from "./bloom";
import { INK } from "./ink";
import { combine, endsAt, lightOf, opensAt, type Launch, type Light } from "./launch";
import { clamp, css, easeOut, hash, mix, smooth, type Rgb } from "./maths";
import { drawRocket } from "./rocket";
import { Strokes } from "./strokes";

interface Halo {
  x: number;
  y: number;
  radius: number;
  ink: Rgb;
  alpha: number;
}

const FALLOFF = [
  [0, 1],
  [0.35, 0.55],
  [0.7, 0.14],
  [1, 0],
] as const;

function drawHalo(ctx: CanvasRenderingContext2D, { x, y, radius, ink, alpha }: Halo) {
  if (alpha < 0.004) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [stop, share] of FALLOFF) gradient.addColorStop(stop, css(ink, alpha * share));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawSmoke(ctx: CanvasRenderingContext2D, l: Launch, light: Light, t: number) {
  const age = t - opensAt(l);
  if (age < 0.25) return;
  const progress = (age - 0.25) / (endsAt(l) - opensAt(l) - 0.25);
  const lit = 0.045 + 0.09 * light.strength;
  const alpha = smooth(0, 0.18, progress) * (1 - progress) * lit * clamp(l.radius / 60, 0.3, 1);
  const ink = mix(INK.dusk, light.colour, 0.5 * light.strength);
  for (let i = 0; i < 3; i++) {
    drawHalo(ctx, {
      x: l.x + (hash(l.seed, i + 30) - 0.5) * l.radius + (7 + WIND) * age,
      y: l.y + (hash(l.seed, i + 33) - 0.5) * l.radius * 0.7 + 2.5 * age,
      radius: l.radius * (0.5 + 0.4 * easeOut(progress)),
      ink,
      alpha: alpha * 1.6,
    });
  }
}

function drawFlash(ctx: CanvasRenderingContext2D, l: Launch, t: number) {
  const { x, y, radius } = l;
  drawHalo(ctx, { x, y, radius: radius * 2.3, ink: l.outer, alpha: 0.3 * lightOf(l, t).strength });
  const age = t - opensAt(l);
  if (age < 0 || age >= 0.3) return;
  const alpha = 0.75 * (1 - age / 0.3) * smooth(0, 0.05, age + 0.02);
  drawHalo(ctx, { x, y, radius: radius * (0.25 + age), ink: INK.cream, alpha });
}

export function drawHanabi(ctx: CanvasRenderingContext2D, launches: readonly Launch[], t: number) {
  const live = launches.filter((l) => t >= l.at && t < endsAt(l));
  const light = combine(live.map((l) => lightOf(l, t)));
  for (const l of live) drawSmoke(ctx, l, light, t);
  for (const l of live) drawFlash(ctx, l, t);
  const strokes = new Strokes();
  for (const l of live) {
    drawRocket(strokes, l, t - l.at);
    new Bloom(strokes, l, t - opensAt(l)).draw();
  }
  strokes.draw(ctx);
}
