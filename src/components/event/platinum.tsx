import type { Lang } from "@/lib/dates";
import styles from "./badges.module.css";

const NAME: Record<Lang, string> = { ja: "プラチナ", en: "Platinum" };

export function PlatinumMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18.75" fill="#141b2e" stroke="#ffffff" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="14.7" fill="none" stroke="#b4c0ce" strokeWidth="1.9" />
      <path
        d="M10.5 25.7 9.1 13.8l6.1 4.8L20 10.5l4.8 8.1 6.1-4.8-1.4 11.9zM10.5 27.1h19v3.3h-19z"
        fill="#e6ebf1"
      />
    </svg>
  );
}

export function PlatinumBadge({ lang }: { lang: Lang }) {
  return (
    <span className={styles.platinum}>
      <PlatinumMark />
      {NAME[lang]}
    </span>
  );
}
