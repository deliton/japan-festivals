import { memo } from "react";
import type { Lang } from "@/lib/dates";
import { TypeIcon } from "../event/type-icon";
import styles from "./marker.module.css";
import { countLabel, type MarkerData, ringOf, sizeOf } from "./markers";

const CROWN = "M19 8L17 -3L22.5 1.5L26 -5L29.5 1.5L35 -3L33 8Q26 5.5 19 8Z";
const QUESTION = "M38.6 39a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.8-1.1 1.6M41 45.6h.01";

function Ring({ marker }: { marker: MarkerData }) {
  const size = sizeOf(marker.count);
  const { radius, whole, matsuri, fireworks, turn } = ringOf(size, marker.matsuri / marker.count);
  const middle = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={middle} cy={middle} r={middle - 1} className={styles.plate} />
      <g fill="none" strokeWidth="5" transform={`rotate(-90 ${middle} ${middle})`}>
        {matsuri > 0 && (
          <circle
            cx={middle}
            cy={middle}
            r={radius}
            className={styles.matsuri}
            strokeDasharray={`${matsuri} ${whole}`}
          />
        )}
        {fireworks > 0 && (
          <circle
            cx={middle}
            cy={middle}
            r={radius}
            className={styles.fireworks}
            strokeDasharray={`${fireworks} ${whole}`}
            strokeDashoffset={-turn}
          />
        )}
      </g>
    </svg>
  );
}

function PlatinumRing() {
  return (
    <>
      <circle cx="26" cy="26" r="20.5" fill="none" stroke="#7c8a9c" strokeWidth="4.2" />
      <circle cx="26" cy="26" r="20.5" fill="none" stroke="#e6ebf1" strokeWidth="2.6" />
      <path d={CROWN} fill="#e6ebf1" stroke="#566476" strokeWidth="1.4" strokeLinejoin="round" />
    </>
  );
}

function Pin({ marker, chosen }: { marker: MarkerData; chosen: boolean }) {
  const { type, platinum, unconfirmed, approximate } = marker;
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" overflow="visible" aria-hidden="true" className={styles[type]}>
      {approximate ? (
        <circle cx="26" cy="26" r="25" className={chosen ? styles.chosenArea : styles.area} />
      ) : (
        <>
          <circle cx="26" cy="26" r="19" className={chosen ? styles.chosenDisc : styles.disc} />
          {chosen && <circle cx="26" cy="26" r="15" className={styles.core} />}
        </>
      )}
      <g transform="translate(13.4 13.4)" className={approximate ? styles.softGlyph : styles.glyph}>
        <TypeIcon type={type} size={25.2} />
      </g>
      {platinum && <PlatinumRing />}
      {unconfirmed && (
        <>
          <circle cx="41" cy="41" r="8" fill="#ffffff" stroke="#141b2e" strokeWidth="1.5" />
          <path d={QUESTION} fill="none" stroke="#141b2e" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function PlatinumCluster({ count }: { count: string }) {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" overflow="visible" aria-hidden="true">
      <circle cx="26" cy="26" r="19" fill="#141b2e" />
      <PlatinumRing />
      <text x="26" y="31.5" textAnchor="middle" fontSize="15" fontWeight="700" fill="#ffffff">
        {count}
      </text>
    </svg>
  );
}

function Face({ marker, lang, chosen }: { marker: MarkerData; lang: Lang; chosen: boolean }) {
  const count = countLabel(marker.count, lang);
  if (marker.kind === "cluster" && marker.platinum) return <PlatinumCluster count={count} />;
  if (marker.kind === "cluster") {
    return (
      <>
        <Ring marker={marker} />
        <span className={styles.count}>{count}</span>
      </>
    );
  }
  return (
    <>
      <Pin marker={marker} chosen={chosen} />
      {marker.count > 1 && <span className={styles.together}>{count}</span>}
    </>
  );
}

interface Props {
  marker: MarkerData;
  lang: Lang;
  label: string;
  chosen: boolean;
  onPress: (marker: MarkerData) => void;
}

export const MarkerButton = memo(function MarkerButton({ marker, lang, label, chosen, onPress }: Props) {
  return (
    <button
      type="button"
      className={chosen ? styles.chosen : styles.marker}
      data-size={marker.kind === "cluster" ? sizeOf(marker.count) : undefined}
      aria-label={label}
      aria-pressed={marker.kind === "pin" ? chosen : undefined}
      onClick={() => onPress(marker)}
    >
      <Face marker={marker} lang={lang} chosen={chosen} />
    </button>
  );
});
