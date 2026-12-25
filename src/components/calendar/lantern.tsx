import styles from "./month-grid.module.css";
import type { DayCount } from "./types";

const FULL = "M13 4h10a11 11 0 0 1 11 11v2a11 11 0 0 1-11 11H13A11 11 0 0 1 2 17v-2A11 11 0 0 1 13 4z";
const HIGH = "M3.2 10h29.6A11 11 0 0 1 34 15v2a11 11 0 0 1-11 11H13A11 11 0 0 1 2 17v-2a11 11 0 0 1 1.2-5z";
const HALF = "M2 16h32v1a11 11 0 0 1-11 11H13A11 11 0 0 1 2 17z";
const LOW = "M3.2 22h29.6A11 11 0 0 1 23 28H13a11 11 0 0 1-9.8-6z";
const OUTLINE = "M13 5h10a10 10 0 0 1 10 10v2a10 10 0 0 1-10 10H13A10 10 0 0 1 3 17v-2A10 10 0 0 1 13 5z";

function light(total: number): string | null {
  if (total >= 30) return FULL;
  if (total >= 10) return HIGH;
  if (total >= 3) return HALF;
  return total > 0 ? LOW : null;
}

export function Lantern({ total, uncertain }: Pick<DayCount, "total" | "uncertain">) {
  const unsure = total > 0 && uncertain === total;
  const lit = light(total);
  return (
    <svg className={styles.lantern} width="36" height="32" viewBox="0 0 36 32" aria-hidden="true">
      <path d="M11 0h14v4H11zM11 28h14v4H11z" className={styles.caps} />
      {unsure ? (
        <path d={OUTLINE} className={styles.outline} />
      ) : (
        <>
          <path d={FULL} className={styles.paper} />
          {lit && <path d={lit} className={styles.light} />}
          <path d="M3 12h30M3 20h30" className={styles.ribs} />
        </>
      )}
    </svg>
  );
}
