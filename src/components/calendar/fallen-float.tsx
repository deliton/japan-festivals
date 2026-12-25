import type { Lang } from "@/lib/dates";
import { COVERS } from "../art/motifs";
import styles from "./calendar.module.css";

const LABEL: Record<Lang, string> = { ja: "倒れただんじりのイラスト", en: "Drawing of a tipped-over danjiri float" };

export function FallenFloat({ lang }: { lang: Lang }) {
  return (
    <svg width="220" height="148" viewBox="0 0 400 270" role="img" aria-label={LABEL[lang]} className={styles.fallen}>
      <g className={styles.ground}>
        <rect x="20" y="244" width="360" height="6" rx="3" />
        <circle cx="62" cy="228" r="18" />
        <circle cx="88" cy="236" r="12" />
        <circle cx="40" cy="238" r="9" />
        <circle cx="322" cy="232" r="16" />
        <circle cx="346" cy="240" r="9" />
      </g>
      <g transform="translate(206 150) rotate(-74) scale(.82) translate(-200 -160)">
        <use href={`${COVERS}#danjiri`} width="400" height="300" />
      </g>
    </svg>
  );
}
