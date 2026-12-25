"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import ui from "../ui/ui.module.css";
import styles from "./fireworks.module.css";
import { mount, wantsStill, whenLoaded, whenSeen, type Mounted } from "./mount";
import type { SkyName } from "./skies";

const WORDS = {
  ja: { pause: "花火の動きを止める", play: "花火を動かす" },
  en: { pause: "Pause the fireworks", play: "Play the fireworks" },
} as const;

interface FireworksProps {
  lang: keyof typeof WORDS;
  sky: SkyName;
  className: string | undefined;
  children: ReactNode;
}

function useFireworks(sky: SkyName) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState<Mounted | null>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element || wantsStill()) return undefined;
    let current: Mounted | undefined;
    let unwatch: (() => void) | undefined;
    let gone = false;
    const begin = async () => {
      current = await mount(element, sky);
      if (gone) current.stop();
      else setMounted(current);
    };
    const cancel = whenLoaded(() => {
      unwatch = whenSeen(element, () => {
        begin().catch(() => setMounted(null));
      });
    });
    return () => {
      gone = true;
      cancel();
      unwatch?.();
      current?.stop();
    };
  }, [sky]);

  return { canvas, mounted };
}

export function Fireworks({ lang, sky, className, children }: FireworksProps) {
  const { canvas, mounted } = useFireworks(sky);
  const [paused, setPaused] = useState(false);
  const toggle = () => {
    mounted?.setPaused(!paused);
    setPaused(!paused);
  };

  return (
    <div className={`${styles.frame} ${className}`} data-live={mounted ? "" : undefined}>
      {children}
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      {mounted && (
        <button type="button" className={styles.control} onClick={toggle}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={paused ? "M4 2.5v11l9-5.5z" : "M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"} />
          </svg>
          <span className={ui.visuallyHidden}>{WORDS[lang][paused ? "play" : "pause"]}</span>
        </button>
      )}
    </div>
  );
}
