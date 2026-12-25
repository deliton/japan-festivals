import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { changed, hrefOf, type ListAddress, SORTS, sortOf } from "./address";
import { LIST } from "./copy";
import styles from "./controls.module.css";
import { NearLink } from "./near-link";
import { Pending } from "./pending";

export function SortControl({ lang, address }: { lang: Lang; address: ListAddress }) {
  const words = LIST[lang];
  const current = sortOf(address);
  return (
    <nav aria-label={words.sort} className={styles.sorts}>
      {SORTS.map((sort) =>
        sort === "distance" ? (
          <NearLink key={sort} lang={lang} address={address} patch={{ sort }} current={current === sort}>
            {words.sorts[sort]}
          </NearLink>
        ) : (
          <Link
            key={sort}
            href={hrefOf(lang, changed(address, { sort }))}
            aria-current={current === sort ? "true" : undefined}
            scroll={false}
            prefetch={false}
          >
            {words.sorts[sort]}
            <Pending />
          </Link>
        ),
      )}
    </nav>
  );
}
