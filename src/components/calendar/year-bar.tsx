import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { countText } from "../home/area-list";
import { CALENDAR, monthName } from "./copy";
import { Pending } from "./pending";
import type { MonthEntry } from "./types";
import styles from "./year-bar.module.css";

const FULL = 26;
const BOTTOM = 28;
const LEAST = 3;

export const lanternHeight = (total: number, most: number): number =>
  total > 0 ? Math.max(LEAST, Math.round(FULL * Math.sqrt(total / most) * 10) / 10) : 0;

function SmallLantern({ id, height }: { id: string; height: number }) {
  return (
    <svg width="20" height="30" viewBox="0 0 20 30" aria-hidden="true">
      <clipPath id={id}>
        <rect x="1" y="2" width="18" height={FULL} rx="8" />
      </clipPath>
      <rect x="1" y="2" width="18" height={FULL} rx="8" className={styles.paper} />
      {height > 0 && (
        <rect clipPath={`url(#${id})`} y={BOTTOM - height} width="20" height={height} className={styles.light} />
      )}
      <path d="M6 0h8v2H6zM6 28h8v2H6z" className={styles.caps} />
    </svg>
  );
}

interface Props {
  lang: Lang;
  entries: readonly MonthEntry[];
  current: string;
  hrefOf: (month: string) => string;
}

export function YearBar({ lang, entries, current, hrefOf }: Props) {
  const most = Math.max(...entries.map((entry) => entry.total));
  return (
    <nav aria-label={CALENDAR[lang].chooseMonth}>
      <ol className={styles.bar}>
        {entries.map(({ month, total, open }) => {
          const label = `${monthName(month, lang)}${lang === "ja" ? "、" : ", "}${countText(total, lang)}`;
          const content = (
            <>
              <SmallLantern id={`lantern-${month}`} height={lanternHeight(total, most)} />
              <span aria-hidden="true">{Number(month.slice(5))}</span>
            </>
          );
          return (
            <li key={month}>
              {open ? (
                <Link
                  href={hrefOf(month)}
                  scroll={false}
                  prefetch={false}
                  aria-label={label}
                  aria-current={month === current ? "page" : undefined}
                >
                  {content}
                  <Pending kind="month" />
                </Link>
              ) : (
                <span role="img" aria-label={label} className={styles.closed}>
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
