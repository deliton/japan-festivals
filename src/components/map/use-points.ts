import { useEffect, useState } from "react";
import { fromFile, type MapPoint, type PointFile } from "./points";
import type { Signal } from "./status";

const NONE: readonly MapPoint[] = [];

async function loadPoints(address: string): Promise<MapPoint[]> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`points answered ${answer.status}`);
  return fromFile((await answer.json()) as PointFile);
}

export function usePoints(address: string, send: (signal: Signal) => void) {
  const [answer, setAnswer] = useState<{ address: string; points: readonly MapPoint[] } | null>(null);
  useEffect(() => {
    let wanted = true;
    loadPoints(address).then(
      (points) => wanted && setAnswer({ address, points }),
      () => wanted && send("pointsError"),
    );
    return () => {
      wanted = false;
    };
  }, [address, send]);
  return { points: answer?.points ?? NONE, arrived: answer !== null, current: answer?.address === address };
}
