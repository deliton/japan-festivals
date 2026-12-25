import { INK } from "./ink";
import { launch, opensAt, type Colours, type Launch, type Spot } from "./launch";
import { hash, pick } from "./maths";
import type { ShellKind } from "./shells";

export interface Stage {
  spots: readonly Spot[];
  floor: number;
}

export const COLOURS = {
  coral: [INK.coral, INK.gold],
  sky: [INK.sky, INK.cream],
  gold: [INK.gold, INK.coral],
  pink: [INK.pink, INK.cream],
  willow: [INK.gold, INK.gold],
} as const satisfies Record<string, Colours>;

const ROTATION: readonly Colours[] = [COLOURS.coral, COLOURS.sky, COLOURS.gold, COLOURS.pink];
const KINDS: readonly ShellKind[] = ["kiku", "botan", "yanagi", "senrin", "yashi", "kiku", "botan"];
const PHRASE = 15;

function verse(stage: Stage, n: number, i: number, opens: number): Launch {
  const seed = n * 41 + i * 7 + 3;
  const place = pick(stage.spots, (i * 2 + n + Math.floor(hash(seed, 1) * 2)) % stage.spots.length);
  const kind = pick(KINDS, (n * 5 + i * 3) % KINDS.length);
  const golden = kind === "yanagi" || kind === "yashi";
  const colours = golden ? COLOURS.gold : pick(ROTATION, (n + i + Math.floor(hash(seed, 2) * 2)) % ROTATION.length);
  const spot = {
    x: place.x + (hash(seed, 5) - 0.5) * 24,
    y: place.y + (hash(seed, 6) - 0.5) * 18,
    radius: place.radius * (0.84 + 0.3 * hash(seed, 3)) * (kind === "yanagi" ? 1.12 : 1),
  };
  return launch({ kind, opens, spot, floor: stage.floor, seed, colours });
}

function phrase(stage: Stage, n: number, start: number): Launch[] {
  let opens = start + 1.4;
  return Array.from({ length: 5 }, (_, i) => {
    const l = verse(stage, n, i, opens);
    const rests = i === 1 || i === 3;
    opens += rests ? 3.1 + hash(l.seed, 7) * 0.9 : 0.62 + hash(l.seed, 8) * 0.75;
    return l;
  });
}

export class Show {
  private phrases = new Map<number, Launch[]>();
  private extra: Launch[] = [];

  constructor(
    readonly stage: Stage,
    readonly opening: readonly Launch[],
    private readonly loopFrom = Infinity,
  ) {}

  at(t: number): Launch[] {
    const scripted = [...this.opening, ...this.extra];
    if (t < this.loopFrom) return scripted;
    const now = Math.floor((t - this.loopFrom) / PHRASE);
    return [...scripted, ...(now > 0 ? this.phrase(now - 1) : []), ...this.phrase(now)];
  }

  add(l: Launch): boolean {
    if (this.at(l.at + 1.2).some((o) => Math.abs(opensAt(o) - opensAt(l)) < 0.4)) return false;
    this.extra = [...this.extra.slice(-11), l];
    return true;
  }

  private phrase(n: number): Launch[] {
    const list = this.phrases.get(n) ?? phrase(this.stage, n, this.loopFrom + n * PHRASE);
    this.phrases.set(n, list);
    this.phrases.delete(n - 2);
    return list;
  }
}
