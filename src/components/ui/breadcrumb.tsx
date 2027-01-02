import Link from "next/link";
import type { Lang } from "@/lib/dates";
import styles from "./breadcrumb.module.css";

export interface Crumb {
  label: string;
  href?: string | undefined;
}

const WORDS = { ja: { label: "現在の位置", home: "トップ" }, en: { label: "You are here", home: "Home" } };

export function Breadcrumb({ lang, trail }: { lang: Lang; trail: Crumb[] }) {
  const words = WORDS[lang];
  return (
    <nav aria-label={words.label}>
      <ol className={styles.trail}>
        {[{ label: words.home, href: `/${lang}` }, ...trail].map((crumb) => (
          <li key={crumb.href ?? crumb.label}>
            {crumb.href ? (
              <Link href={crumb.href} prefetch={false}>
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page">{crumb.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
