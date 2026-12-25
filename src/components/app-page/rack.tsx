import type { Lang } from "@/lib/dates";
import { PlatinumMark } from "../event/platinum";
import { APP } from "./copy";
import styles from "./rack.module.css";

const PLATINUM = 3;

export function Rack({ lang }: { lang: Lang }) {
  const words = APP[lang];
  return (
    <section className={styles.rack} data-night="">
      <div className={styles.inner}>
        <h2>{words.rack}</h2>
        <ul>
          {words.plaques.map(({ title, text }, index) => (
            <li key={title}>
              <h3>
                {title}
                {index === PLATINUM && <PlatinumMark size={34} />}
              </h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
