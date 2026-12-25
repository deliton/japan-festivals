import styles from "./app-page.module.css";

const BODY = "M22 16H50C64 26 68 46 68 64S64 102 50 112H22C8 102 4 82 4 64S8 26 22 16Z";
const RIBS = "M12 28H60M6.5 42H65.5M4 56H68M4 70H68M6.5 84H65.5M12 98H60";

export function PaperLantern({ kanji }: { kanji: string }) {
  return (
    <svg width="72" height="136" viewBox="0 0 72 136" className={styles.lantern} aria-hidden="true">
      <path d="M36 0V8" className={styles.cord} />
      <path d="M20 8H52V17H20ZM20 111H52V120H20Z" fill="var(--ink)" />
      <path d="M36 120V134" stroke="var(--matsuri)" strokeWidth="5" />
      <path d={BODY} fill="var(--matsuri)" />
      <path d={RIBS} stroke="var(--surface)" strokeWidth="1.5" opacity="0.35" />
      <text x="36" y="79" textAnchor="middle" className={styles.kanji}>
        {kanji}
      </text>
    </svg>
  );
}
