import { type FocusEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";

const TURN = 7000;
const SLOW = /2g|3g/;

function mayPlay(): boolean {
  const { connection } = navigator as { connection?: { saveData?: boolean; effectiveType?: string } };
  if (connection?.saveData || SLOW.test(connection?.effectiveType ?? "")) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function usePlaying(count: number) {
  const [playing, setPlaying] = useState(false);
  const touched = useRef(false);

  const play = useCallback((wanted: boolean) => {
    touched.current = true;
    setPlaying(wanted);
  }, []);

  useEffect(() => {
    const begin = () => {
      const isTyping = document.activeElement instanceof HTMLInputElement;
      setPlaying(!touched.current && !isTyping && count > 1 && mayPlay());
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => window.removeEventListener("load", begin);
  }, [count]);

  useEffect(() => {
    const stop = (event: Event) => {
      if (event.target instanceof HTMLInputElement) play(false);
    };
    document.addEventListener("focusin", stop);
    return () => document.removeEventListener("focusin", stop);
  }, [play]);

  return { playing, play };
}

function useHold() {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  return {
    held: hovered || focused,
    hold: {
      onFocus: ({ target }: FocusEvent) => setFocused(target.matches(":focus-visible")),
      onBlur: () => setFocused(false),
      onPointerEnter: ({ pointerType }: PointerEvent) => setHovered(pointerType === "mouse"),
      onPointerLeave: () => setHovered(false),
    },
  };
}

export function useTurns({ count, start }: { count: number; start: number }) {
  const [active, setActive] = useState(start);
  const { held, hold } = useHold();
  const [ready, setReady] = useState<ReadonlySet<number>>(() => new Set());
  const { playing, play } = usePlaying(count);
  const next = (active + 1) % count;
  const waiting = playing && !held && ready.has(next);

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
    loaded: (index: number) => setReady((old) => (old.has(index) ? old : new Set(old).add(index))),
    choose: (index: number) => {
      play(false);
      setActive(index);
    },
    toggle: () => play(!playing),
    hold,
  };
}
