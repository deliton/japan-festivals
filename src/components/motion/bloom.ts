import { INK } from "./ink";
import type { Launch } from "./launch";
import { clamp, easeOut, hash, lerp, pick, smooth, type Rgb } from "./maths";
import { drawFlower } from "./rocket";
import { fallOf, paletteOf, reachOf, type ShellKind, type Spark } from "./shells";
import type { Point, Strokes } from "./strokes";

export const WIND = 3.2;

function youth(kind: ShellKind, age: number): number {
  if (kind === "yashi" || kind === "yanagi") return 1;
  const isRound = kind === "botan" || kind === "kitsune";
  return isRound ? smooth(0.3, 0.6, age) : smooth(0.1, 0.9, age);
}

export class Bloom {
  private readonly scale: number;

  constructor(
    private readonly strokes: Strokes,
    private readonly launch: Launch,
    private readonly age: number,
  ) {
    this.scale = clamp(launch.radius / 56, 0.5, 1.15);
  }

  draw() {
    const { shell, kind } = this.launch;
    if (this.age < 0 || this.age > shell.life + 0.4) return;
    const palette = paletteOf(shell, this.age);
    shell.sparks.forEach((spark, i) => {
      const ink = pick(palette, spark.group);
      if (kind === "senrin") this.flower(spark, i, ink);
      else this.spark(spark, i, ink);
      if (kind === "yashi") this.crackle(spark, i, pick(palette, 1));
    });
    if (kind === "yanagi") this.embers();
  }

  private position(spark: Spark, age: number): Point {
    const { x, y, radius, shell } = this.launch;
    const reach = radius * reachOf(shell, age);
    return [x + spark.x * reach + WIND * age * age * 0.5, y + spark.y * reach + fallOf(shell, this.scale, age)];
  }

  private tail(i: number, progress: number) {
    const { shell, kind, seed } = this.launch;
    const longest = shell.trail * (0.7 + 0.45 * hash(seed, i + 60));
    const shrink = kind === "yanagi" ? 1 : lerp(1, 0.55, smooth(0.3, 0.9, progress));
    return Math.min(longest, this.age * (kind === "yashi" ? 0.66 : 0.5)) * shrink * youth(kind, this.age);
  }

  private spark(spark: Spark, i: number, ink: Rgb) {
    const { shell, seed } = this.launch;
    const progress = this.age / (spark.life * shell.life);
    if (progress > 1) return;
    const flickers = progress > 0.55 && hash(seed + i, Math.floor(this.age * 11)) < 0.36;
    const depth = 0.74 + 0.26 * (spark.z * 0.5 + 0.5);
    const steps = shell.trail > 0.5 ? 9 : shell.trail > 0.2 ? 5 : 2;
    const tail = this.tail(i, progress);
    const points = Array.from({ length: steps + 1 }, (_, j) =>
      this.position(spark, Math.max(0, this.age - (tail * j) / steps)),
    );
    const width = 2.4 * this.scale * spark.width * lerp(1, 0.45, smooth(0.35, 1, progress));
    this.strokes.streak(points, width, ink, (1 - smooth(0.52, 1, progress)) * (flickers ? 0.35 : 1) * depth);
  }

  private crackle(spark: Spark, i: number, ink: Rgb) {
    const seed = this.launch.seed + i;
    const life = spark.life * this.launch.shell.life;
    for (let j = 0; j < 4; j++) {
      const born = 0.45 + j * 0.09;
      const spent = (this.age / life - born) / 0.3;
      if (spent <= 0 || spent >= 1) continue;
      const [x, y] = this.position(spark, born * life);
      const spread = easeOut(spent);
      const dx = (hash(seed, j) - 0.5) * 16 * spread;
      const dy = (hash(seed, j + 9) - 0.5) * 12 * spread + 9 * spent * spent;
      this.strokes.dot([x + dx, y + dy], 1.3 * (1 - spent), ink, 1 - spent);
    }
  }

  private flower(spark: Spark, i: number, ink: Rgb) {
    const open = this.age - spark.delay;
    const { radius, seed } = this.launch;
    if (open < 0) {
      const line = [
        this.position(spark, this.age),
        this.position(spark, Math.max(0, this.age - Math.min(0.09, this.age * 0.4) * youth("senrin", this.age))),
      ];
      this.strokes.streak(line, 1.1, INK.gold, 0.5 * (1 - smooth(spark.delay * 0.4, spark.delay, this.age) * 0.6));
    } else if (open < 0.95) {
      const [x, y] = this.position(spark, spark.delay);
      const size = radius * (0.2 + 0.1 * hash(seed, i));
      drawFlower(this.strokes, { centre: [x, y + open * 5], radius: size, seed: seed + i * 17, ink }, open / 0.95);
    }
  }

  private embers() {
    const { seed, shell } = this.launch;
    for (let i = 0; i < 44; i++) {
      const born = 0.6 + 2 * hash(seed, i + 700);
      const spent = (this.age - born) / 0.9;
      if (spent < 0 || spent > 1) continue;
      const spark = pick(shell.sparks, Math.floor(hash(seed, i + 750) * shell.sparks.length));
      const [x, y] = this.position(spark, born - 0.25);
      const dx = 5 * (hash(seed, i + 800) - 0.5) * spent;
      this.strokes.dot([x + dx, y + 12 * spent * spent], 0.95 * (1 - spent * 0.6), INK.gold, (1 - spent) * 0.8);
    }
  }
}
