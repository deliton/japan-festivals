import { useEffect, useState } from "react";

const TURN = 7000;
const SLOW = /2g|3g/;

interface Turns {
  count: number;
  start: number;
  ready: ReadonlySet<number>;
}

function mayPlay(): boolean {
  const { connection } = navigator as { connection?: { saveData?: boolean; effectiveType?: string } };
  if (connection?.saveData || SLOW.test(connection?.effectiveType ?? "")) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useTurns({ count, start, ready }: Turns) {
  const [active, setActive] = useState(start);
  const [playing, setPlaying] = useState(false);
  const next = (active + 1) % count;
  const waiting = playing && ready.has(next);

  useEffect(() => {
    const begin = () => setPlaying(count > 1 && mayPlay());
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => window.removeEventListener("load", begin);
  }, [count]);

  useEffect(() => {
    const stop = (event: Event) => {
      if (event.target instanceof HTMLInputElement) setPlaying(false);
    };
    document.addEventListener("focusin", stop);
    return () => document.removeEventListener("focusin", stop);
  }, []);

  useEffect(() => {
    if (!waiting) return undefined;
    const timer = window.setTimeout(() => setActive(next), TURN);
    return () => window.clearTimeout(timer);
  }, [waiting, next]);

  return {
    active,
    playing,
    waiting,
    isMounted: (index: number) => [start, active, playing ? next : active].includes(index) || ready.has(index),
    choose: (index: number) => {
      setPlaying(false);
      setActive(index);
    },
    toggle: () => setPlaying((old) => !old),
  };
}
