import { drawHanabi } from "./hanabi";
import { INK } from "./ink";
import { css, TAU } from "./maths";
import type { Show } from "./show";
import { SKIES, skyShow, stageBelow, starsOf, type Sky, type SkyName, type Star } from "./skies";

interface Fit {
  scale: number;
  x: number;
  y: number;
}

const DENSITY = 2;
const LONGEST_STEP = 0.05;

export function cover(size: Sky["size"], box: Sky["size"], position: string): Fit {
  const [across = 0.5, down = 0.5] = position.split(" ").map((part) => Number.parseFloat(part) / 100);
  const scale = Math.max(box[0] / size[0], box[1] / size[1]);
  return { scale, x: (box[0] - size[0] * scale) * across, y: (box[1] - size[1] * scale) * down };
}

function drawStars(ctx: CanvasRenderingContext2D, stars: readonly Star[], t: number) {
  ctx.fillStyle = css(INK.cream);
  stars.forEach(({ x, y, radius, pace }, i) => {
    ctx.globalAlpha = 0.52 + 0.24 * Math.sin(t * pace * TAU + i * 1.7);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

export class Player {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly sky: Sky;
  private readonly stars: readonly Star[];
  private show: Show;
  private top = 0;
  private density = 1;
  private fit: Fit = { scale: 1, x: 0, y: 0 };
  private request = 0;
  private last = 0;
  private time = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    name: SkyName,
  ) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("this browser gave no canvas to draw on");
    this.ctx = ctx;
    this.sky = SKIES[name];
    this.show = skyShow(this.sky, this.sky.stage);
    this.stars = starsOf(this.sky);
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    this.density = Math.min(DENSITY, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * this.density);
    this.canvas.height = Math.round(height * this.density);
    this.fit = cover(this.sky.size, [width, height], getComputedStyle(this.canvas).objectPosition);
    this.keepBelow(-this.fit.y / (this.fit.scale * this.sky.unit));
    this.draw();
  }

  play() {
    if (this.request) return;
    this.last = performance.now();
    this.request = requestAnimationFrame(this.tick);
  }

  pause() {
    cancelAnimationFrame(this.request);
    this.request = 0;
  }

  private keepBelow(top: number) {
    if (Math.abs(top - this.top) < 1) return;
    this.top = top;
    this.show = skyShow(this.sky, stageBelow(this.sky, top));
  }

  private readonly tick = (now: number) => {
    this.time += Math.min(LONGEST_STEP, Math.max(0, now - this.last) / 1000);
    this.last = now;
    this.draw();
    this.request = requestAnimationFrame(this.tick);
  };

  private draw() {
    const { ctx, density, fit } = this;
    const zoom = fit.scale * this.sky.unit * density;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = css(INK.night);
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(zoom, 0, 0, zoom, fit.x * density, fit.y * density);
    drawStars(ctx, this.stars, this.time);
    drawHanabi(ctx, this.show.at(this.time), this.time);
  }
}
