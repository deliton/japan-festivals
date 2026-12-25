import { useMemo } from "react";
import { createPortal } from "react-dom";
import type { Lang } from "@/lib/dates";
import type { PlacedMarker } from "./engine";
import { MarkerButton } from "./marker-button";
import styles from "./marker.module.css";
import { covers, labelOf, type MarkerData } from "./markers";
import type { MapPoint } from "./points";

interface Props {
  markers: readonly PlacedMarker[];
  points: readonly MapPoint[];
  chosen: MapPoint | undefined;
  lang: Lang;
  onPress: (marker: MarkerData) => void;
}

export function Markers({ markers, points, chosen, lang, onPress }: Props) {
  const byId = useMemo(() => new Map(points.map((point) => [point.id, point])), [points]);
  const isShown = markers.some(({ key, data }) => key !== "chosen" && data && covers(data, chosen));
  return markers.map(({ key, element, data }) => {
    if (!data) return createPortal(<span className={styles.here} />, element, key);
    if (key === "chosen" && isShown) return null;
    const button = (
      <MarkerButton
        marker={data}
        lang={lang}
        label={labelOf(data, byId, lang)}
        chosen={covers(data, chosen)}
        onPress={onPress}
      />
    );
    return createPortal(button, element, key);
  });
}
