import type { ReactNode } from "react";
import styles from "./message.module.css";

interface Props {
  title: string;
  picture: ReactNode;
  actions: ReactNode;
  children: ReactNode;
}

export function Message({ title, picture, actions, children }: Props) {
  return (
    <div className={styles.message}>
      {picture}
      <h2>{title}</h2>
      {children}
      <div className={styles.actions}>{actions}</div>
    </div>
  );
}
