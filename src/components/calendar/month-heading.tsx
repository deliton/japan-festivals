import type { Lang } from "@/lib/dates";
import type { Motif } from "../art/covers";
import { Cover } from "../event/cover";
import ui from "../ui/ui.module.css";
import styles from "./calendar.module.css";
import { CALENDAR, fullMonth, monthName } from "./copy";

const MOTIFS: readonly Motif[] = [
  "fire",
  "setsubun",
  "kagura",
  "lion_dance",
  "mikoshi",
  "summer_night",
  "fireworks",
  "bon_dance",
  "lantern",
  "danjiri",
  "ebisu",
  "general",
];

const ILLUSTRATION: Record<Lang, string> = { ja: "イラスト", en: "Illustration" };

export function MonthHeading({ lang, month, area = null }: { lang: Lang; month: string; area?: string | null }) {
  const number = Number(month.slice(5));
  const motif = MOTIFS[number - 1] ?? "general";
  return (
    <div className={styles.heading}>
      <h1>
        <span className={ui.visuallyHidden}>{CALENDAR[lang].heading(fullMonth(month, lang), area)}</span>
        <span aria-hidden="true">
          {area && <span className={styles.area}>{area}</span>}
          <span className={styles.month}>
            <span className={styles.numeral}>{lang === "ja" ? number : monthName(month, lang)}</span>
            {lang === "ja" && <span className={styles.unit}>月</span>}
            <span className={styles.yearNumber}>{month.slice(0, 4)}</span>
          </span>
        </span>
      </h1>
      <div className={styles.picture}>
        <Cover event={{ id: number, motif, type: "matsuri" }} />
        <span>{ILLUSTRATION[lang]}</span>
      </div>
    </div>
  );
}
