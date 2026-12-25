import styles from "./prose.module.css";

export function Marked({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\])/).map((part) =>
    part.startsWith("[") ? (
      <mark key={part} className={styles.mark}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
