import type { Lang } from "@/lib/dates";
import type { Rank, RankName, Tier } from "@/lib/types";
import { rankOf } from "@/lib/rank";
import ui from "../ui/ui.module.css";
import { RANK } from "./copy";
import { METAL, metalClass, NIGHT } from "./metals";
import styles from "./rank.module.css";

export function Medal({ rank, size = 20 }: { rank: Rank; size?: number }) {
  const { fill, medal } = METAL[rank];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g transform="translate(1 1) scale(.95)">
        <circle cx="20" cy="20" r="19" fill={NIGHT} stroke="#ffffff" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="15.5" fill="none" stroke={fill} strokeWidth="2" />
        <path d={medal} fill={fill} />
      </g>
    </svg>
  );
}

function AllRanks({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M12 20h.01M20 20h.01M28 20h.01" stroke="currentColor" strokeWidth="5.6" strokeLinecap="round" />
    </svg>
  );
}

export function RankChoice({ name, lang, size = 22 }: { name: RankName | undefined; lang: Lang; size?: number }) {
  return (
    <>
      {name ? <Medal rank={rankOf(name)} size={size} /> : <AllRanks size={size} />}
      {name ? RANK[lang].atLeast[name] : RANK[lang].all}
    </>
  );
}

export function RankBadge({ tier, lang }: { tier: Tier; lang: Lang }) {
  if (tier === 0) return null;
  return (
    <span className={`${styles.badge} ${metalClass(styles, tier)}`}>
      <Medal rank={tier} />
      {RANK[lang].names[tier]}
    </span>
  );
}

export function RankMark({ tier, lang, size }: { tier: Tier; lang: Lang; size?: number | undefined }) {
  if (tier === 0) return null;
  return (
    <span className={styles.mark}>
      <Medal rank={tier} {...(size && { size })} />
      <span className={ui.visuallyHidden}>{RANK[lang].names[tier]}</span>
    </span>
  );
}
