import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { hrefOf, type ListAddress, MAX_PAGES, PAGE_SIZE } from "./address";
import { anchorOf } from "./cards";
import { LIST } from "./copy";
import styles from "./more.module.css";
import { Pending } from "./pending";

function MoreLink({ lang, address }: { lang: Lang; address: ListAddress }) {
  const words = LIST[lang];
  const { offset, page } = address;
  if (page === MAX_PAGES) {
    return (
      <Link
        href={hrefOf(lang, { ...address, offset: offset + MAX_PAGES * PAGE_SIZE, page: 1 })}
        className={styles.more}
        prefetch={false}
      >
        {words.next}
      </Link>
    );
  }
  return (
    <Link
      href={`${hrefOf(lang, { ...address, page: page + 1 })}#${anchorOf(page * PAGE_SIZE)}`}
      className={styles.more}
      scroll={false}
      prefetch={false}
    >
      <Pending adds />
      <span>{words.more}</span>
      <span aria-live="polite">{words.loading}</span>
    </Link>
  );
}

export function More({ lang, address, more }: { lang: Lang; address: ListAddress; more: boolean }) {
  if (!more && address.offset === 0) return null;
  return (
    <div className={styles.bar}>
      {address.offset > 0 && (
        <Link href={hrefOf(lang, { ...address, offset: 0, page: 1 })} className={styles.more} prefetch={false}>
          {LIST[lang].start}
        </Link>
      )}
      {more && <MoreLink lang={lang} address={address} />}
    </div>
  );
}
