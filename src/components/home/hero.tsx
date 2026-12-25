import type { Lang } from "@/lib/dates";
import { Fireworks } from "../motion/fireworks";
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
      <div className={styles.scene}>
        <img src="/art/home-day.svg" alt="" width={1600} height={480} loading="lazy" className={styles.day} />
        <div className={styles.night}>
          <Fireworks lang={lang} sky="home" className={styles.sky}>
            <img src="/art/home-sky.svg" alt="" width={1600} height={480} loading="lazy" />
          </Fireworks>
          <img src="/art/home-skyline.svg" alt="" width={1600} height={480} loading="lazy" className={styles.skyline} />
        </div>
      </div>
    </div>
  );
}
