"use client";

import { type ReactNode, type RefObject, useState } from "react";
import type { Lang } from "@/lib/dates";
import { locate } from "../places/locate";
import { Icon } from "../ui/icon";
import { MAP } from "./copy";
import type { MapEngine } from "./engine";
import styles from "./map-frame.module.css";
import type { MapStatus } from "./status";

function Credit({ lang }: { lang: Lang }) {
  return (
    <p className={styles.credit} aria-label={MAP[lang].credit} lang="en">
      <a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> Data
      from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
    </p>
  );
}

type Search = "idle" | "busy" | "denied";

function Controls({ engine, lang }: { engine: MapEngine; lang: Lang }) {
  const [search, setSearch] = useState<Search>("idle");
  const words = MAP[lang];
  const findMe = async () => {
    setSearch("busy");
    try {
      const spot = await locate();
      engine.fix("here", { ...spot, data: null });
      engine.goTo(spot);
      setSearch("idle");
    } catch {
      setSearch("denied");
    }
  };
  return (
    <>
      <div className={styles.controls}>
        <button type="button" aria-label={words.zoomIn} onClick={() => engine.zoomBy(1)}>
          <Icon name="plus" />
        </button>
        <button type="button" aria-label={words.zoomOut} onClick={() => engine.zoomBy(-1)}>
          <Icon name="minus" />
        </button>
        <button type="button" aria-label={words.here} aria-busy={search === "busy"} onClick={findMe}>
          <Icon name="locate" />
        </button>
      </div>
      <p role="status" className={styles.message}>
        {search === "busy" && words.locating}
        {search === "denied" && words.denied}
      </p>
    </>
  );
}

function Panel({ status, lang, art, onRetry }: { status: MapStatus; lang: Lang; art: ReactNode; onRetry: () => void }) {
  const words = MAP[lang];
  const failed = status.phase === "failed";
  return (
    <div
      role="status"
      className={status.phase === "ready" ? styles.noPanel : styles.panel}
      data-trouble={status.trouble ?? undefined}
    >
      {status.phase === "loading" && (
        <>
          <Icon name="map" size={32} />
          <p>{words.loading}</p>
        </>
      )}
      {failed && (
        <>
          {art}
          <p>{words.failed}</p>
          <button type="button" className={styles.retry} onClick={onRetry}>
            {words.retry}
          </button>
        </>
      )}
    </div>
  );
}

interface Props {
  lang: Lang;
  frame: RefObject<HTMLDivElement | null>;
  container: RefObject<HTMLDivElement | null>;
  status: MapStatus;
  engine: MapEngine | null;
  art: ReactNode;
  onRetry: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function MapFrame({ lang, frame, container, status, engine, art, onRetry, onClose, children }: Props) {
  return (
    <div
      ref={frame}
      tabIndex={-1}
      className={styles.frame}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <a href="#results" className={styles.skip}>
        {MAP[lang].skip}
      </a>
      <div ref={container} className={styles.map} inert={status.phase !== "ready"} />
      {engine && <Controls engine={engine} lang={lang} />}
      {engine && children}
      <Panel status={status} lang={lang} art={art} onRetry={onRetry} />
      <Credit lang={lang} />
    </div>
  );
}
