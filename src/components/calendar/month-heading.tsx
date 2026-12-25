import type { Lang } from "@/lib/dates";
import type { Art } from "../art/covers";
import { Picture } from "../event/cover";
import ui from "../ui/ui.module.css";
import styles from "./calendar.module.css";
import { CALENDAR, fullMonth, MONTH_SIGN } from "./copy";

const PICTURES: readonly Art[] = [
  "fire",
  "setsubun",
  "shide",
  "lion_dance",
  "mikoshi",
  "summer_night",
  "fireworks",
  "bon_dance",
  "lantern",
  "lattice",
  "ebisu",
  "general",
];

const ILLUSTRATION: Record<Lang, string> = { ja: "イラスト", en: "Illustration" };

export function MonthHeading({ lang, month, area = null }: { lang: Lang; month: string; area?: string | null }) {
  const number = Number(month.slice(5));
  const { name, unit } = MONTH_SIGN[lang](month);
  return (
    <div className={styles.heading}>
      <h1>
        <span className={ui.visuallyHidden}>{CALENDAR[lang].heading(fullMonth(month, lang), area)}</span>
        <span aria-hidden="true">
          {area && <span className={styles.area}>{area}</span>}
          <span className={styles.month}>
            <span className={styles.numeral}>{name}</span>
            {unit && <span className={styles.unit}>{unit}</span>}
            <span className={styles.yearNumber}>{month.slice(0, 4)}</span>
          </span>
        </span>
      </h1>
      <div className={styles.picture}>
        <Picture art={PICTURES[number - 1] ?? "general"} scheme="night" />
        <span>{ILLUSTRATION[lang]}</span>
      </div>
    </div>
  );
}
