import type { ReactNode } from "react";
import styles from "./app-page.module.css";

interface Props {
  words: { title: string; text: readonly string[] };
  side?: "left" | "right" | "below" | undefined;
  visual: ReactNode;
  children?: ReactNode | undefined;
}

export function Stop({ words, side = "right", visual, children }: Props) {
  return (
    <section className={`${styles.stop} ${styles[side]}`}>
      <div className={styles.words}>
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
