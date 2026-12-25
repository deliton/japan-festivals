import { clamp, css, pick, TAU, type Rgb } from "./maths";

export type Point = readonly [number, number];

function taper(points: readonly Point[], width: number): Point[] {
  const last = points.length - 1;
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach(([x, y], i) => {
    const ahead = pick(points, Math.max(0, i - 1));
    const behind = pick(points, Math.min(last, i + 1));
    const length = Math.hypot(behind[0] - ahead[0], behind[1] - ahead[1]) || 1;
    const half = (width / 2) * Math.pow(1 - i / last, 0.75);
    const dx = (-(behind[1] - ahead[1]) / length) * half;
    const dy = ((behind[0] - ahead[0]) / length) * half;
    left.push([x + dx, y + dy]);
    right.push([x - dx, y - dy]);
  });
  return [...left.toReversed(), ...right];
}

export class Strokes {
  private batches = new Map<string, { ink: Rgb; alpha: number; path: Path2D }>();

  dot([x, y]: Point, radius: number, ink: Rgb, alpha: number) {
    const path = radius > 0.05 ? this.batch(ink, alpha) : null;
    path?.moveTo(x + radius, y);
    path?.arc(x, y, radius, 0, TAU);
  }

  streak(points: readonly Point[], width: number, ink: Rgb, alpha: number) {
    const path = points.length > 1 ? this.batch(ink, alpha) : null;
    if (!path) return;
    taper(points, width).forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
    path.closePath();
    const [x, y] = pick(points, 0);
    path.moveTo(x + width / 2, y);
    path.arc(x, y, width / 2, 0, TAU);
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const { ink, alpha, path } of this.batches.values()) {
      ctx.fillStyle = css(ink, alpha);
      ctx.fill(path);
    }
  }

  private batch(ink: Rgb, alpha: number): Path2D | null {
    const level = Math.round(clamp(alpha) * 10);
    if (level === 0) return null;
    const key = `${ink[0] >> 2},${ink[1] >> 2},${ink[2] >> 2},${level}`;
    const found = this.batches.get(key) ?? { ink, alpha: level / 10, path: new Path2D() };
    this.batches.set(key, found);
    return found.path;
  }
}
