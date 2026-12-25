"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Lang } from "@/lib/dates";
import { type Places, usePlaces } from "../places/store";
import ui from "../ui/ui.module.css";
import { ChosenCard } from "./chosen-card";
import { MAP } from "./copy";
import type { MapEngine } from "./engine";
import styles from "./explorer.module.css";
import { MapFrame } from "./map-frame";
import { Markers } from "./marker-layer";
import { chosenMarker, type MarkerData } from "./markers";
import { listAddress, type MapQuery, searchOf, type Trial } from "./period";
import { type MapEvent, type MapPoint, ROWS } from "./points";
import { type Listing, Results } from "./results";
import { useMap } from "./use-map";
import { type Box, inBox } from "./view";

const NOBODY: readonly MapPoint[] = [];
const NOWHERE: Places = [];

interface Choosing {
  search: string;
  engine: MapEngine | null;
  points: readonly MapPoint[];
  holdFocus: () => void;
}

function useChosen({ search, engine, points, holdFocus }: Choosing) {
  const [state, setState] = useState({ search, chosen: NOBODY });
  const chosen = state.search === search ? state.chosen : NOBODY;
  const choose = useCallback((next: readonly MapPoint[]) => setState({ search, chosen: next }), [search]);
  const press = useCallback(
    (marker: MarkerData) => {
      if (marker.kind === "cluster" && engine?.open(marker)) {
        holdFocus();
        return;
      }
      choose(points.filter((point) => inBox(marker.box, point)));
      engine?.uncover(marker);
    },
    [engine, points, choose, holdFocus],
  );
  useEffect(() => {
    engine?.choose(chosenMarker(chosen));
  }, [engine, chosen]);
  return { chosen, choose, press };
}

function useEscape(open: boolean, close: () => void) {
  const leave = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && !document.querySelector(":popover-open")) close();
  });
  useEffect(() => {
    if (!open) return undefined;
    const listen = (event: KeyboardEvent) => leave(event);
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [open]);
}

function listInside(area: Box | null, points: readonly MapPoint[] | null, lang: Lang): Listing | null {
  if (!area || !points) return null;
  const inside = points.filter((point) => inBox(area, point));
  const { inView, wholeList } = MAP[lang];
  const more = inside.length > ROWS ? wholeList : null;
  return { title: inView, events: inside.slice(0, ROWS), total: inside.length, more };
}

function NothingInView({ lang, onWiden }: { lang: Lang; onWiden: () => void }) {
  return (
    <>
      <p>{MAP[lang].nothingInView}</p>
      <button type="button" className={ui.secondary} onClick={onWiden}>
        {MAP[lang].widen}
      </button>
    </>
  );
}

function NothingListed({ lang, query }: { lang: Lang; query: MapQuery }) {
  const words = MAP[lang];
  return (
    <>
      <p>{words.nothing[query.period]}</p>
      {query.period !== "all" && (
        <Link href={`/${lang}/map${searchOf({ ...query, period: "all" })}`}>{words.everything}</Link>
      )}
    </>
  );
}

interface Props {
  lang: Lang;
  query: MapQuery;
  events: readonly MapEvent[];
  total: number;
  unmapped: number;
  rest: number;
  trial?: Trial | undefined;
  art: ReactNode;
  children: ReactNode;
}

function useExplorer({ lang, query, trial }: Pick<Props, "lang" | "query" | "trial">) {
  const search = searchOf(query);
  const frame = useRef<HTMLDivElement>(null);
  const places = usePlaces();
  const { clearArea, retry, ...map } = useMap({ lang, search, places: query.area ? NOWHERE : places, trial });
  const { engine } = map;
  const points = map.points ?? NOBODY;
  const holdFocus = useCallback(() => frame.current?.focus({ preventScroll: true }), []);
  const { chosen, choose, press } = useChosen({ search, engine, points, holdFocus });
  const close = () => {
    holdFocus();
    choose(NOBODY);
  };
  useEscape(chosen.length > 0, close);
  return {
    ...map,
    frame,
    places,
    points,
    chosen,
    press,
    inside: listInside(map.area, map.points, lang),
    close,
    tryAgain: () => {
      holdFocus();
      retry();
    },
    show: (point: MapPoint) => {
      choose([point]);
      engine?.goTo(point);
      frame.current?.scrollIntoView({ block: "nearest" });
    },
    widen: () => {
      holdFocus();
      engine?.showAll();
      clearArea();
    },
  };
}

export function MapExplorer({ lang, query, events, total, unmapped, rest, trial, art, children }: Props) {
  const map = useExplorer({ lang, query, trial });
  const { frame, container, status, engine, places, chosen, inside } = map;
  const more = rest > 0 ? MAP[lang].more(rest) : null;
  return (
    <div className={styles.layout}>
      <div className={styles.head}>{children}</div>
      <MapFrame {...{ lang, frame, container, status, engine, art }} onRetry={map.tryAgain}>
        <Markers markers={map.markers} points={map.points} chosen={chosen[0]} lang={lang} onPress={map.press} />
        <ChosenCard events={chosen} lang={lang} places={places} onClose={map.close} />
      </MapFrame>
      <Results
        listing={inside ?? { title: MAP[lang].listOf[query.period], events, total, more }}
        listHref={listAddress(lang, query)}
        lang={lang}
        places={places}
        ready={engine !== null}
        chosen={chosen}
        onShow={map.show}
        unmapped={inside ? 0 : unmapped}
        empty={inside ? <NothingInView lang={lang} onWiden={map.widen} /> : <NothingListed lang={lang} query={query} />}
      />
    </div>
  );
}
