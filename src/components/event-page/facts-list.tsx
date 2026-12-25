import type { ReactNode } from "react";
import styles from "./facts.module.css";

export interface Fact {
  key: string;
  label: string;
  value: ReactNode;
  lang?: "ja" | undefined;
  notes?: readonly string[] | undefined;
}

export function FactsList({ facts, stacked = false }: { facts: readonly Fact[]; stacked?: boolean }) {
  return (
    <dl className={stacked ? styles.stacked : styles.facts}>
      {facts.map(({ key, label, value, lang, notes = [] }) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>
            <span lang={lang}>{value}</span>
            {notes.map((note) => (
              <small key={note}>{note}</small>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
