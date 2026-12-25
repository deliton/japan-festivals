import type { InputHTMLAttributes, ReactNode } from "react";
import styles from "./forms.module.css";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
}

export function Field({ label, ...input }: FieldProps) {
  return (
    <label className={styles.field}>
      {label}
      <input {...input} />
    </label>
  );
}

export function Check({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className={styles.check}>
      <input type="checkbox" name={name} required />
      <span>{children}</span>
    </label>
  );
}
