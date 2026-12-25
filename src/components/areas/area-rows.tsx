import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { countText } from "../home/area-list";
import styles from "./areas.module.css";
import { AREAS, localName } from "./copy";

interface Item {
  code: string;
  name_ja: string;
  name_en: string;
  events: number;
  path: string;
}

export function AreaRows({ items, lang, columns }: { items: readonly Item[]; lang: Lang; columns: 2 | 3 | 4 }) {
  return (
    <ul className={`${styles.rows} ${styles[`columns${columns}`]}`}>
      {items.map((item) => (
        <li key={item.code}>
          {item.events > 0 ? (
            <Link href={`/${lang}${item.path}`} prefetch={false}>
              <span>{localName(item, lang)}</span>
              <small>{countText(item.events, lang)}</small>
            </Link>
          ) : (
            <span className={styles.pending}>
              <span>{localName(item, lang)}</span>
              <small>{AREAS[lang].notCovered}</small>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
