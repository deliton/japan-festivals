import type { ReactNode } from "react";
import styles from "./errors.module.css";

export function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className={styles.notice}>
      <img src="/art/tipped-danjiri.svg" alt="" width={260} height={176} />
      <h1>{title}</h1>
      <p>{text}</p>
      {children}
    </div>
  );
}
