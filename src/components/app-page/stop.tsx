import type { Lang } from "@/lib/dates";
import { DayNight, type Pair } from "../landing/day-night";
import { Phone, type Screen } from "../landing/phone";
import styles from "./stop.module.css";

interface Props {
  words: { title: string; text: string };
  photos: Pair;
  screen: Screen;
  lang: Lang;
  today: string;
}

export function Stop({ words, photos, screen, lang, today }: Props) {
  return (
    <section className={styles.stop}>
      <div className={styles.words}>
        <h2>{words.title}</h2>
        <p>{words.text}</p>
      </div>
      <div className={styles.side}>
        <DayNight {...photos} today={today} fills="half" />
        <Phone screen={screen} lang={lang} />
      </div>
    </section>
  );
}
