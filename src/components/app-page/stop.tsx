import type { ReactNode } from "react";
import styles from "./app-page.module.css";
import { PaperLantern } from "./paper-lantern";

interface Props {
  words: { kanji: string; gloss: string | null; title: string; text: readonly string[] };
  id?: string | undefined;
  side?: "left" | "right" | "below" | undefined;
  visual: ReactNode;
  children?: ReactNode | undefined;
}

export function Stop({ words, id, side = "right", visual, children }: Props) {
  return (
    <section id={id} className={`${styles.stop} ${styles[side]}`}>
      <div className={styles.words}>
        <div className={styles.hang}>
          <PaperLantern kanji={words.kanji} />
          {words.gloss && <span>{words.gloss}</span>}
        </div>
        <h2>{words.title}</h2>
        <div className={styles.text}>
          {words.text.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {children}
        </div>
      </div>
      <div className={styles.visual}>{visual}</div>
    </section>
  );
}
