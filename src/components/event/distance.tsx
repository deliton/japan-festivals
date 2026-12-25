import type { Lang } from "@/lib/dates";
import { Icon, type IconName } from "../ui/icon";
import styles from "./event-card.module.css";

const ICONS: readonly IconName[] = ["home", "place2", "place3"];

const from: Record<Lang, (name: string) => string> = { ja: (name) => `${name}から`, en: (name) => `From ${name}: ` };

export function kmText(km: number, lang: Lang): string {
  const rounded = km < 10 ? Math.max(1, Math.round(km)) : km < 100 ? Math.round(km) : Math.round(km / 10) * 10;
  return lang === "ja" ? `約${rounded}km` : `about ${rounded} km`;
}

export function Distance({ km, slot, name, lang }: { km: number; slot: number; name: string; lang: Lang }) {
  return (
    <span className={styles.distance}>
      <Icon name={ICONS[slot] ?? "place"} size={15} />
      <span className={styles.hidden}>{from[lang](name)}</span>
      {kmText(km, lang)}
    </span>
  );
}
