import type { ReactNode } from "react";
import { Icon } from "../ui/icon";
import styles from "./filters.module.css";

interface Props {
  name: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  kind?: "checkbox" | "radio" | undefined;
  children: ReactNode;
}

export function Choice({ name, value, checked, onChange, kind = "checkbox", children }: Props) {
  return (
    <label className={styles.choice}>
      <input
        type={kind}
        name={name}
        value={value}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <Icon name="check" size={16} weight={2.2} />
      <span>{children}</span>
    </label>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className={styles.group}>
      <legend>{title}</legend>
      <div className={styles.choices}>{children}</div>
    </fieldset>
  );
}

export function toggled<Value>(
  every: readonly Value[],
  chosen: readonly Value[],
  value: Value,
  on: boolean,
): readonly Value[] {
  const current = chosen.length === 0 ? every : chosen;
  const next = every.filter((item) => (item === value ? on : current.includes(item)));
  return next.length === every.length ? [] : next;
}
