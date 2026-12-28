import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { TYPE_LABEL } from "@/lib/text";
import { TYPES } from "@/lib/types";
import { TypeIcon } from "../event/type-icon";
import { RankLinks } from "../rank/rank-links";
import { MAP } from "./copy";
import styles from "./filters.module.css";
import { type MapQuery, PERIODS, searchOf } from "./period";

interface Props {
  lang: Lang;
  query: MapQuery;
  area?: { name_ja: string; name_en: string } | undefined;
}

function AreaLine({ lang, area, href }: { lang: Lang; area: NonNullable<Props["area"]>; href: string }) {
  const words = MAP[lang];
  return (
    <p className={styles.area}>
      <span>
        {words.area}
        <strong>{lang === "ja" ? area.name_ja : area.name_en}</strong>
      </span>
      <Link href={href} scroll={false} prefetch={false}>
        {words.everywhere}
      </Link>
    </p>
  );
}

export function Filters({ lang, query, area }: Props) {
  const words = MAP[lang];
  const to = (changed: Partial<MapQuery>) => `/${lang}/map${searchOf({ ...query, ...changed })}`;
  return (
    <div className={styles.filters}>
      {area && <AreaLine lang={lang} area={area} href={to({ area: undefined })} />}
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
      <RankLinks lang={lang} current={query.tier} hrefOf={(tier) => to({ tier })} />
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
