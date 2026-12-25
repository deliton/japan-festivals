import Link from "next/link";
import type { Lang } from "@/lib/dates";
import ui from "../ui/ui.module.css";
import { SOURCES } from "./copy";
import styles from "./sources.module.css";

export function PhotoPages({ lang, page, pages }: { lang: Lang; page: number; pages: number }) {
  const words = SOURCES[lang];
  const hrefOf = (number: number) => `/${lang}/sources${number > 1 ? `/${number}` : ""}`;
  return (
    <nav aria-label={words.photoPages} className={styles.pages}>
      {page > 1 && (
        <Link href={hrefOf(page - 1)} className={ui.secondary} prefetch={false}>
          {words.previous}
        </Link>
      )}
      <span>
        {page} / {pages}
      </span>
      {page < pages && (
        <Link href={hrefOf(page + 1)} className={ui.secondary} prefetch={false}>
          {words.next}
        </Link>
      )}
    </nav>
  );
}
