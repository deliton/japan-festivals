import { memo } from "react";
import type { Lang } from "@/lib/dates";
import type { Rank } from "@/lib/types";
import { TypeIcon } from "../event/type-icon";
import { METAL, metalClass, NIGHT } from "../rank/metals";
import styles from "./marker.module.css";
import { countLabel, type MarkerData, ringOf, sizeOf } from "./markers";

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

const RING: Record<Rank, { line: number; metal: number }> = {
  1: { line: 3.8, metal: 2.2 },
  2: { line: 4.2, metal: 2.6 },
  3: { line: 4.6, metal: 2.8 },
};

function RankRing({ rank }: { rank: Rank }) {
  const { fill, line, crest } = METAL[rank];
  return (
    <g className={metalClass(styles, rank)}>
      <circle cx="26" cy="26" r="20.5" fill="none" stroke={line} strokeWidth={RING[rank].line} />
      <circle cx="26" cy="26" r="20.5" fill="none" stroke={fill} strokeWidth={RING[rank].metal} />
      <path d={crest} fill={fill} stroke={line} strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  );
}

function Pin({ marker, chosen }: { marker: MarkerData; chosen: boolean }) {
  const { type, tier, unconfirmed, approximate } = marker;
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
      {tier !== 0 && <RankRing rank={tier} />}
      {unconfirmed && (
        <>
          <circle cx="41" cy="41" r="8" fill="#ffffff" stroke="#141b2e" strokeWidth="1.5" />
          <path d={QUESTION} fill="none" stroke="#141b2e" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function RankCluster({ count, rank }: { count: string; rank: Rank }) {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" overflow="visible" aria-hidden="true">
      <circle cx="26" cy="26" r="19" fill={NIGHT} />
      <RankRing rank={rank} />
      <text x="26" y="31.5" textAnchor="middle" fontSize="15" fontWeight="700" fill="#ffffff">
        {count}
      </text>
    </svg>
  );
}

function Face({ marker, lang, chosen }: { marker: MarkerData; lang: Lang; chosen: boolean }) {
  const count = countLabel(marker.count, lang);
  const { tier } = marker;
  if (marker.kind === "cluster" && tier !== 0) return <RankCluster count={count} rank={tier} />;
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
