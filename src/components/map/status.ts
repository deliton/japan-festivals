export type Trouble = "tiles" | "slow" | "webgl" | "script" | "points";

export type Signal =
  "tile" | "tileError" | "settled" | "serverDown" | "noWebgl" | "scriptError" | "pointsError" | "timeout" | "retry";

export interface MapStatus {
  phase: "loading" | "ready" | "failed";
  trouble: Trouble | null;
  attempt: number;
  tileErrors: number;
}

export interface Report {
  signal: Signal;
  attempt: number;
}

export const GIVE_UP_AFTER = 12_000;

const loading = (attempt: number): MapStatus => ({ phase: "loading", trouble: null, attempt, tileErrors: 0 });

export const START = loading(1);

const FATAL: Partial<Record<Signal, Trouble>> = {
  serverDown: "tiles",
  noWebgl: "webgl",
  scriptError: "script",
  pointsError: "points",
  timeout: "slow",
};

const ready = (status: MapStatus): MapStatus => ({ ...status, phase: "ready", trouble: null });
const failed = (status: MapStatus, trouble: Trouble): MapStatus => ({ ...status, phase: "failed", trouble });

function whileLoading(status: MapStatus, signal: Signal): MapStatus {
  if (signal === "tile") return ready(status);
  if (signal === "tileError") return { ...status, tileErrors: status.tileErrors + 1 };
  if (signal === "settled") return status.tileErrors > 0 ? failed(status, "tiles") : status;
  const trouble = FATAL[signal];
  return trouble ? failed(status, trouble) : status;
}

function whileFailed(status: MapStatus, signal: Signal): MapStatus {
  if (signal === "retry") return loading(status.attempt + 1);
  return signal === "tile" && status.trouble === "slow" ? ready(status) : status;
}

export function nextStatus(status: MapStatus, { signal, attempt }: Report): MapStatus {
  if (attempt !== status.attempt) return status;
  if (status.phase === "loading") return whileLoading(status, signal);
  if (status.phase === "failed") return whileFailed(status, signal);
  return signal === "pointsError" ? failed(status, "points") : status;
}

export interface MapTrouble {
  sourceId?: string | undefined;
  tile?: unknown | undefined;
  message?: string | undefined;
}

export function signalOf({ sourceId, tile, message }: MapTrouble, base: string): Signal | null {
  if (message?.includes("Worker failed to load")) return "scriptError";
  if (sourceId !== base) return null;
  return tile ? "tileError" : "serverDown";
}
