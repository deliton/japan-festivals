import type { Lang } from "@/lib/dates";
import { Scene } from "../scene/scene";
import { Icon } from "../ui/icon";
import { HOME } from "./copy";
import styles from "./hero.module.css";
import { NearMe } from "./near-me";

export function Hero({ lang }: { lang: Lang }) {
  const words = HOME[lang];
  return (
    <div className={styles.hero}>
      <div className={styles.find}>
        <h1>{words.title}</h1>
        <form action={`/${lang}/list`} role="search" className={styles.search}>
          <label>
            <Icon name="search" />
            <input
              type="search"
              name="q"
              aria-label={words.search}
              placeholder={words.searchHint}
              autoComplete="off"
              enterKeyHint="search"
            />
          </label>
          <NearMe lang={lang} />
        </form>
      </div>
      <Scene lang={lang} name="home" className={styles.scene} />
    </div>
  );
}
