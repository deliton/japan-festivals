"use client";

import { type ReactNode, type RefObject, useLayoutEffect, useState } from "react";
import type { Lang } from "@/lib/dates";
import { locate } from "../places/locate";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { MAP } from "./copy";
import type { MapEngine } from "./engine";
import styles from "./map-frame.module.css";
import type { MapStatus } from "./status";

function Credit({ lang }: { lang: Lang }) {
  const words = MAP[lang];
  return (
    <p className={styles.credit} aria-label={words.credit} lang="en">
      <a href="https://openfreemap.org">{words.tiles}</a> <a href="https://www.openmaptiles.org/">{words.schema}</a>{" "}
      {words.dataFrom} <a href="https://www.openstreetmap.org/copyright">{words.data}</a>
    </p>
  );
}

type Search = "idle" | "busy" | "found" | "denied";

function useFocusKept(frame: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const element = frame.current;
    return () => {
      if (element?.contains(document.activeElement)) element.focus({ preventScroll: true });
    };
  }, [frame]);
}

function Controls({ engine, lang, frame }: { engine: MapEngine } & Pick<Props, "lang" | "frame">) {
  useFocusKept(frame);
  const [search, setSearch] = useState<Search>("idle");
  const words = MAP[lang];
  const findMe = async () => {
    setSearch("busy");
    try {
      const spot = await locate();
      engine.showHere(spot);
      engine.goTo(spot);
      setSearch("found");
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
        <button type="button" aria-label={words.here} aria-busy={search === "busy"} onClick={() => void findMe()}>
          <Icon name="locate" />
        </button>
      </div>
      <p role="status" className={search === "found" ? ui.visuallyHidden : styles.message}>
        {search === "busy" && words.locating}
        {search === "found" && words.found}
        {search === "denied" && words.denied}
      </p>
    </>
  );
}

interface PanelProps extends Pick<Props, "status" | "lang" | "art" | "onRetry"> {
  drawn: boolean;
}

function Panel({ status, lang, art, onRetry, drawn }: PanelProps) {
  const words = MAP[lang];
  const failed = status.phase === "failed";
  const look = drawn ? styles.note : styles.panel;
  return (
    <div
      role="status"
      className={status.phase === "ready" ? styles.noPanel : look}
      data-trouble={status.trouble ?? undefined}
    >
      {status.phase === "loading" && (
        <>
          {!drawn && <Icon name="map" size={32} />}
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
  children: ReactNode;
}

export function MapFrame({ lang, frame, container, status, engine, art, onRetry, children }: Props) {
  return (
    <div ref={frame} tabIndex={-1} className={styles.frame}>
      <a href="#results" className={styles.skip}>
        {MAP[lang].skip}
      </a>
      <div ref={container} className={styles.map} inert={engine === null} />
      {engine && <Controls engine={engine} lang={lang} frame={frame} />}
      {engine && children}
      <Panel status={status} lang={lang} art={art} onRetry={onRetry} drawn={engine !== null} />
      <Credit lang={lang} />
    </div>
  );
}
