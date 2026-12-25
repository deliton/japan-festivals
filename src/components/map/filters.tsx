import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { TYPE_LABEL } from "@/lib/text";
import { TYPES } from "@/lib/types";
import { TypeIcon } from "../event/type-icon";
import { MAP } from "./copy";
import styles from "./filters.module.css";
import { type MapQuery, PERIODS, searchOf } from "./period";

export function Filters({ lang, query }: { lang: Lang; query: MapQuery }) {
  const words = MAP[lang];
  const to = (changed: Partial<MapQuery>) => `/${lang}/map${searchOf({ ...query, ...changed })}`;
  return (
    <div className={styles.filters}>
      <nav aria-label={words.period} className={styles.periods}>
        {PERIODS.map((period) => (
          <Link
            key={period}
            href={to({ period })}
            aria-current={period === query.period}
            scroll={false}
            prefetch={false}
          >
            {words.periods[period]}
          </Link>
        ))}
      </nav>
      <nav aria-label={words.type} className={styles.types}>
        {TYPES.map((type) => {
          const active = type === query.type;
          return (
            <Link
              key={type}
              href={to({ type: active ? undefined : type })}
              aria-current={active}
              scroll={false}
              prefetch={false}
            >
              <TypeIcon type={type} size={16} />
              {TYPE_LABEL[type][lang]}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
