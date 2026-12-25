import type { Player } from "./player";
import type { SkyName } from "./skies";

export interface Mounted {
  setPaused(paused: boolean): void;
  stop(): void;
}

const REDUCED = "(prefers-reduced-motion: reduce)";

function whenIdle(run: () => void): () => void {
  if (typeof requestIdleCallback === "function") {
    const id = requestIdleCallback(run, { timeout: 2500 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(run, 600);
  return () => clearTimeout(id);
}

export function whenLoaded(run: () => void): () => void {
  let cancel: (() => void) | undefined;
  const start = () => {
    cancel = whenIdle(run);
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
  return () => {
    window.removeEventListener("load", start);
    cancel?.();
  };
}

export function whenSeen(canvas: HTMLCanvasElement, run: () => void): () => void {
  const sight = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    sight.disconnect();
    run();
  });
  sight.observe(canvas);
  return () => sight.disconnect();
}

export function wantsStill(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return matchMedia(REDUCED).matches || connection?.saveData === true;
}

function follow(canvas: HTMLCanvasElement, player: Player): Mounted {
  const reduced = matchMedia(REDUCED);
  let visible = false;
  let paused = false;
  const update = () => {
    if (visible && !document.hidden && !paused && !reduced.matches) player.play();
    else player.pause();
  };
  const sight = new IntersectionObserver((entries) => {
    visible = entries.at(-1)?.isIntersecting ?? false;
    update();
  });
  const size = new ResizeObserver(() => player.resize());
  sight.observe(canvas);
  size.observe(canvas);
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  return {
    setPaused(next) {
      paused = next;
      update();
    },
    stop() {
      player.pause();
      sight.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    },
  };
}

export async function mount(canvas: HTMLCanvasElement, sky: SkyName): Promise<Mounted> {
  const { Player } = await import("./player");
  return follow(canvas, new Player(canvas, sky));
}
