import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import ui from "../ui/ui.module.css";
import { APP } from "./copy";
import styles from "./frame.module.css";

export function Frame({ title, lang, children }: { title: string; lang: Lang; children: ReactNode }) {
  return (
    <figure className={styles.figure}>
      <p className={styles.title}>{title}</p>
      {children}
      <figcaption className={ui.muted}>{APP[lang].frameNote}</figcaption>
    </figure>
  );
}
