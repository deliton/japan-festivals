import type { Lang } from "@/lib/dates";
import { Symbol } from "../brand/symbol";
import { Wordmark } from "../brand/wordmark";
import { SHELL } from "../shell/copy";
import shell from "../shell/shell.module.css";

const ENTRIES = ["list", "map", "calendar", "areas"] as const;

export function PlainHeader({ lang }: { lang: Lang }) {
  const words = SHELL[lang];
  return (
    <header className={shell.header}>
      <div className={shell.bar}>
        <a href={`/${lang}`} className={shell.logo} aria-label={words.home}>
          <Symbol size={34} />
          <Wordmark height={22} />
        </a>
        <nav aria-label={words.main} className={shell.nav}>
          {ENTRIES.map((entry) => (
            <a key={entry} href={`/${lang}/${entry}`}>
              {words[entry]}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
