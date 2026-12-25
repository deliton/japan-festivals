"use client";

import { usePathname } from "next/navigation";
import { type Lang, LANGS } from "@/lib/dates";
import styles from "./shell.module.css";

const GROUP: Record<Lang, string> = { ja: "言語", en: "Language" };
const NAMES: Record<Lang, string> = { ja: "日本語", en: "English" };

function sameFestival(lang: Lang, rest: string): string | null {
  if (!rest.startsWith("/events/")) return null;
  const link = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${lang}"]`);
  return link && new URL(link.href).pathname;
}

export function LanguageSwitch({ lang }: { lang: Lang }) {
  const rest = usePathname().replace(/^\/(ja|en)(?=\/|$)/, "");
  return (
    <div role="group" aria-label={GROUP[lang]} className={styles.languages}>
      {LANGS.map((item) => (
        <a
          key={item}
          href={`/${item}${rest}`}
          lang={item}
          hrefLang={item}
          aria-current={item === lang ? "true" : undefined}
          onClick={(event) => {
            event.currentTarget.href = `${sameFestival(item, rest) ?? `/${item}${rest}`}${window.location.search}`;
          }}
        >
          {NAMES[item]}
        </a>
      ))}
    </div>
  );
}
