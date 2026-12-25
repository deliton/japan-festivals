import type { Lang } from "@/lib/dates";
import styles from "./ad-slot.module.css";

const UNITS = { list: process.env.NEXT_PUBLIC_AD_UNIT_LIST, event: process.env.NEXT_PUBLIC_AD_UNIT_EVENT };

const LABEL: Record<Lang, string> = { ja: "広告", en: "Advertisements" };

export type AdShape = "banner" | "box";

export const hasAd = (slot: keyof typeof UNITS) => Boolean(process.env.NEXT_PUBLIC_AD_CLIENT && UNITS[slot]);

export function AdSlot({ lang, slot, shape }: { lang: Lang; slot: keyof typeof UNITS; shape: AdShape }) {
  if (!hasAd(slot)) return null;
  return (
    <aside aria-label={LABEL[lang]} className={styles.slot}>
      <div className={styles[shape]}>
        <small>{LABEL[lang]}</small>
        <ins className="adsbygoogle" data-ad-client={process.env.NEXT_PUBLIC_AD_CLIENT} data-ad-slot={UNITS[slot]} />
      </div>
    </aside>
  );
}
