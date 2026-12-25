import type { Lang } from "@/lib/dates";
import { Fireworks } from "../motion/fireworks";
import styles from "./hero.module.css";

export function Sky({ lang }: { lang: Lang }) {
  return (
    <Fireworks lang={lang} sky="app" className={styles.sky}>
      <img src="/art/app-sky.svg" alt="" width={1600} height={1000} />
    </Fireworks>
  );
}
