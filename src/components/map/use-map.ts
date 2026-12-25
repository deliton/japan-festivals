import { type RefObject, useCallback, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState } from "react";
import type { Lang } from "@/lib/dates";
import type { Places } from "../places/store";
import { pointsAddress } from "./addresses";
import { MAP } from "./copy";
import type * as Engine from "./engine";
import type { Trial } from "./period";
import { GIVE_UP_AFTER, nextStatus, type Signal, START } from "./status";
import { useDark } from "./use-dark";
import { usePoints } from "./use-points";
import { type Box, startBox } from "./view";
import { WORKER } from "./worker";

type EngineFile = typeof Engine;
type Send = (signal: Signal) => void;

const TRIAL_TILES: Partial<Record<Trial, string>> = { down: "/map-preview/no-answer", slow: "never://answers" };

function hasWebgl(): boolean {
  const context = document.createElement("canvas").getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}

function loadEngine(trial?: Trial): Promise<EngineFile> {
  if (trial === "noscript") return Promise.reject(new Error("preview without the script"));
  void fetch(WORKER)
    .then((answer) => answer.arrayBuffer())
    .catch(() => undefined);
  return import("./engine");
}

function useStatus() {
  const [status, report] = useReducer(nextStatus, START);
  const { attempt } = status;
  const send = useCallback((signal: Signal) => report({ signal, attempt }), [attempt]);
  return { status, send };
}

function useEngineFile(send: Send, trial?: Trial): EngineFile | null {
  const [loaded, setLoaded] = useState<{ send: Send; file: EngineFile } | null>(null);
  useEffect(() => {
    let wanted = true;
    const timer = setTimeout(() => send("timeout"), GIVE_UP_AFTER);
    if (trial === "nowebgl" || !hasWebgl()) send("noWebgl");
    else {
      loadEngine(trial).then(
        (file) => wanted && setLoaded({ send, file }),
        () => send("scriptError"),
      );
    }
    return () => {
      wanted = false;
      clearTimeout(timer);
    };
  }, [send, trial]);
  return loaded?.send === send ? loaded.file : null;
}

function useArea(search: string) {
  const [area, setArea] = useState<Box | null>(null);
  const [shown, setShown] = useState(search);
  if (shown !== search) {
    setShown(search);
    setArea(null);
  }
  return [area, setArea] as const;
}

interface Making extends Omit<Engine.EngineOptions, "container" | "onStart" | "onMarkers" | "onSignal"> {
  container: RefObject<HTMLDivElement | null>;
  file: EngineFile | null;
  send: Send;
}

function useEngine({ container, file, send, ...options }: Making) {
  const [engine, setEngine] = useState<Engine.MapEngine | null>(null);
  const [markers, setMarkers] = useState<readonly Engine.PlacedMarker[]>([]);
  const { points, start, dark } = options;
  const create = useEffectEvent(({ MapEngine }: EngineFile, element: HTMLElement) => {
    return new MapEngine({ ...options, container: element, onStart: setEngine, onSignal: send, onMarkers: setMarkers });
  });
  useEffect(() => {
    if (!file || !container.current) return undefined;
    let made: Engine.MapEngine | null = null;
    try {
      made = create(file, container.current);
    } catch {
      send("noWebgl");
    }
    return () => {
      made?.remove();
      setEngine(null);
      setMarkers([]);
    };
  }, [file, container, send]);
  useEffect(() => engine?.update(points, start), [engine, points, start]);
  useEffect(() => engine?.setDark(dark), [engine, dark]);
  return { engine, markers };
}

interface Wanted {
  lang: Lang;
  search: string;
  places: Places;
  trial?: Trial | undefined;
}

export function useMap({ lang, search, places, trial }: Wanted) {
  const container = useRef<HTMLDivElement>(null);
  const { status, send } = useStatus();
  const simulated = status.attempt === START.attempt ? trial : undefined;
  const file = useEngineFile(send, simulated);
  const { points, arrived, current } = usePoints(pointsAddress(lang, search), send);
  const [area, setArea] = useArea(search);
  const start = useMemo(() => startBox(points, places), [points, places]);
  const { engine, markers } = useEngine({
    container,
    file: arrived ? file : null,
    send,
    lang,
    label: MAP[lang].label,
    dark: useDark(),
    points,
    start,
    tiles: simulated && TRIAL_TILES[simulated],
    onArea: setArea,
  });
  return {
    container,
    status,
    engine: status.phase === "failed" ? null : engine,
    markers,
    points: current ? points : null,
    area: status.phase === "failed" ? null : area,
    clearArea: useCallback(() => setArea(null), [setArea]),
    retry: useCallback(() => {
      setArea(null);
      send("retry");
    }, [send, setArea]),
  };
}
