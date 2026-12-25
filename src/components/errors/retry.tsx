import type { Lang } from "@/lib/dates";
import { ERRORS } from "./copy";
import styles from "./errors.module.css";

export function Retry({ lang, retry }: { lang: Lang; retry: () => void }) {
  return (
    <button
      type="button"
      onClick={() => (navigator.onLine ? window.location.reload() : retry())}
      className={styles.retry}
    >
      {ERRORS[lang].retry}
    </button>
  );
}
