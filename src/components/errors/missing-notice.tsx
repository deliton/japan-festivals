import type { Lang } from "@/lib/dates";
import { SHELL } from "../shell/copy";
import { Icon } from "../ui/icon";
import { ERRORS } from "./copy";
import styles from "./errors.module.css";
import { Notice } from "./notice";
import { WaysBack } from "./ways-back";

export function MissingNotice({ lang }: { lang: Lang }) {
  const words = SHELL[lang];
  return (
    <Notice {...ERRORS[lang].missing}>
      <form action={`/${lang}/list`} role="search" className={styles.search}>
        <Icon name="search" />
        <input
          type="search"
          name="q"
          aria-label={words.search}
          placeholder={words.searchHint}
          autoComplete="off"
          enterKeyHint="search"
        />
      </form>
      <WaysBack lang={lang} />
    </Notice>
  );
}
