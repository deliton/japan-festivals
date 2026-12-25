"use client";

import { useToday } from "../event/today";
import styles from "./date-panel.module.css";

interface Props {
  text: string;
  over: string;
  until: string | null;
}

export function Warning({ text, over, until }: Props) {
  const today = useToday();
  if (!today || !until || today <= until) return <span>{text}</span>;
  return (
    <span className={styles.replaced}>
      <span aria-hidden="true">{text}</span>
      <span>{over}</span>
    </span>
  );
}
