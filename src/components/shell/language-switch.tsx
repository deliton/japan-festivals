"use client";

import { usePathname } from "next/navigation";
import { type Lang, LANGS } from "@/lib/dates";
import styles from "./shell.module.css";

const NAMES: Record<Lang, string> = { ja: "日本語", en: "English" };

export function LanguageSwitch({ lang }: { lang: Lang }) {
  const rest = usePathname().replace(/^\/(ja|en)(?=\/|$)/, "");
  return (
    <div role="group" aria-label="言語 / Language" className={styles.languages}>
      {LANGS.map((item) => (
        <a
          key={item}
          href={`/${item}${rest}`}
          lang={item}
          hrefLang={item}
          aria-current={item === lang ? "true" : undefined}
          onClick={(event) => {
            event.currentTarget.href = `/${item}${rest}${window.location.search}`;
          }}
        >
          {NAMES[item]}
        </a>
      ))}
    </div>
  );
}
