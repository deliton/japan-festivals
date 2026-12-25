import type { Lang } from "@/lib/dates";
import { Symbol } from "../brand/symbol";
import { Wordmark } from "../brand/wordmark";
import { PlacesDialog } from "../places/places-dialog";
import { Icon } from "../ui/icon";
import search from "../ui/search.module.css";
import ui from "../ui/ui.module.css";
import { SHELL } from "./copy";
import { LanguageSwitch } from "./language-switch";
import { MainNav } from "./main-nav";
import styles from "./shell.module.css";

function SearchForm({ lang }: { lang: Lang }) {
  const words = SHELL[lang];
  return (
    <form action={`/${lang}/list`} role="search" className={styles.search}>
      <label className={search.box}>
        <Icon name="search" size={18} />
        <input type="search" name="q" aria-label={words.search} placeholder={words.searchHint} autoComplete="off" />
      </label>
    </form>
  );
}

export function Header({ lang }: { lang: Lang }) {
  const words = SHELL[lang];
  return (
    <header className={styles.header}>
      <a href="#main" className={styles.skip}>
        {words.skip}
      </a>
      <div className={styles.bar}>
        <a href={`/${lang}`} className={styles.logo} aria-label={words.home}>
          <Symbol size={34} />
          <Wordmark height={22} />
        </a>
        <MainNav lang={lang} />
        <SearchForm lang={lang} />
        <a href={`/${lang}/list#search`} className={`${ui.round} ${styles.searchLink}`} aria-label={words.search}>
          <Icon name="search" />
        </a>
        <button type="button" popoverTarget="places" className={styles.places}>
          <Icon name="place" size={20} />
          <span>{words.places}</span>
        </button>
        <LanguageSwitch lang={lang} />
      </div>
      <PlacesDialog lang={lang} />
    </header>
  );
}
