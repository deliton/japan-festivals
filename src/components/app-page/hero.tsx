import Link from "next/link";
import type { Lang } from "@/lib/dates";
import ui from "../ui/ui.module.css";
import { APP } from "./copy";
import styles from "./hero.module.css";
import { Sky } from "./sky";
import { UnlitLantern } from "./unlit-lantern";

function Status({ lang }: { lang: Lang }) {
  const words = APP[lang];
  return (
    <div className={styles.status}>
      <UnlitLantern />
      <p>
        <strong>{words.status}</strong>
        <span>{words.statusMore}</span>
      </p>
    </div>
  );
}

export function AppHero({ lang }: { lang: Lang }) {
  const words = APP[lang];
  return (
    <div className={styles.hero} data-night="">
      <div className={styles.scene}>
        <Sky lang={lang} />
        <img src="/art/app-road.svg" alt="" width={1600} height={1000} className={styles.road} fetchPriority="high" />
      </div>
      <div className={styles.inner}>
        <h1>
          <span className={styles.product}>{words.product}</span>
          {words.headline.map((line) => (
            <span key={line} className={styles.line}>
              {line}
              {lang === "en" && " "}
            </span>
          ))}
        </h1>
        <p className={styles.lead}>{words.lead}</p>
        <Status lang={lang} />
        <div className={styles.actions}>
          <Link href={`/${lang}/list`} className={ui.primary}>
            {words.site}
          </Link>
          <a href="#tour" className={ui.secondary}>
            {words.tour}
          </a>
        </div>
      </div>
    </div>
  );
}
