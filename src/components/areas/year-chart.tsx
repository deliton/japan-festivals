import type { Lang } from "@/lib/dates";
import { countText } from "../home/area-list";
import styles from "./areas.module.css";
import { monthName } from "./year";

const TALLEST = 48;
const SHORTEST = 2;

interface Props {
  counts: readonly number[];
  lang: Lang;
  hrefOf?: (month: number) => string;
}

export function YearChart({ counts, lang, hrefOf }: Props) {
  const most = Math.max(1, ...counts);
  return (
    <ol className={styles.chart}>
      {counts.map((count, index) => {
        const month = index + 1;
        const Bar = hrefOf ? "a" : "div";
        const label = `${monthName(month, lang)}${lang === "ja" ? " " : ", "}${countText(count, lang)}`;
        return (
          <li key={month}>
            <Bar {...(hrefOf && { href: hrefOf(month), "aria-label": label })}>
              <b>{count}</b>
              <span
                className={count > 0 ? styles.bar : styles.noBar}
                style={{ height: Math.max(SHORTEST, Math.round((count / most) * TALLEST)) }}
              />
              <span className={styles.month}>{monthName(month, lang, true)}</span>
            </Bar>
          </li>
        );
      })}
    </ol>
  );
}
