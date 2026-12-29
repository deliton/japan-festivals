import type { Lang } from "@/lib/dates";
import { Symbol } from "../brand/symbol";
import { Wordmark } from "../brand/wordmark";
import { CODE_URL, SHELL } from "./copy";
import { LanguageSwitch } from "./language-switch";
import styles from "./shell.module.css";

const ENTRIES = ["this-week", "this-weekend", "areas", "about", "sources", "app", "support", "privacy"] as const;

export function Footer({ lang }: { lang: Lang }) {
  const words = SHELL[lang];
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <nav aria-label={words.footer}>
          {ENTRIES.map((entry) => (
            <a key={entry} href={`/${lang}/${entry}`}>
              {words[entry]}
            </a>
          ))}
          <a href={CODE_URL} rel="noopener">
            {words.code}
          </a>
        </nav>
        <div className={styles.footerEnd}>
          <a href={`/${lang}`} className={styles.logo} aria-label={words.home}>
            <Symbol size={28} />
            <Wordmark height={18} />
          </a>
          <LanguageSwitch lang={lang} />
        </div>
      </div>
    </footer>
  );
}
