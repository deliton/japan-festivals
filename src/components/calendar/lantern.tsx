import { type ReactNode, useId } from "react";
import { GOLD, type Tier } from "@/lib/types";
import { METAL, NIGHT } from "../rank/metals";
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

const CAPS = "M11 0h14v4H11zM11 28h14v4H11z";
const METAL_CAPS = "M11 0h14a1 1 0 0 1 1 1v3H10V1a1 1 0 0 1 1-1zM10 28h16v3a1 1 0 0 1-1 1H11a1 1 0 0 1-1-1z";
const ROOF = "M7 1.2Q8.5 4.5 12 4.5H24Q27.5 4.5 29 1.2Q26 2 24 .5H12Q10 2 7 1.2Z";
const FOOT = "M10.5 28H25.5L24 31.5H12ZM16.3 34L15.3 38H20.7L19.7 34Z";
const CROWN = "M13.7 19.2L13 13L15.9 15L18 11.2L20.1 15L23 13L22.3 19.2Z";
const ONE = "M18 12.6L20.7 16L18 19.4L15.3 16Z";
const TWO = "M14.5 12.6L17.2 16L14.5 19.4L11.8 16ZM21.5 12.6L24.2 16L21.5 19.4L18.8 16Z";

function Bronze() {
  const { fill } = METAL[1];
  return (
    <>
      <path d={METAL_CAPS} fill={fill} />
      <circle cx="18" cy="16" r="5.5" fill={fill} stroke={NIGHT} />
      <path d={ONE} fill={NIGHT} />
    </>
  );
}

function Silver() {
  const { fill } = METAL[2];
  return (
    <>
      <path d={METAL_CAPS} fill={fill} />
      <rect x="2.5" y="4.5" width="31" height="23" rx="10.5" fill="none" stroke={fill} strokeWidth="1.2" />
      <rect x="8.5" y="11" width="19" height="10" rx="5" fill={fill} stroke={NIGHT} />
      <path d={TWO} fill={NIGHT} />
    </>
  );
}

function Gold() {
  const { fill } = METAL[3];
  const id = useId();
  const shine = `url(#${id})`;
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".5" stopColor={fill} />
          <stop offset="1" stopColor="#c8922a" />
        </linearGradient>
      </defs>
      <rect x="0" y="2" width="36" height="28" rx="13" fill={fill} opacity=".22" />
      <g fill="none" stroke={shine} strokeWidth="1.5" strokeLinecap="round">
        <rect x="2" y="4" width="32" height="24" rx="11" strokeWidth="1.8" />
        <circle cx="18" cy="-2.6" r="2.3" />
        <path d="M12.5 31.5V35" />
        <path d="M23.5 31.5V35" />
      </g>
      <path d={ROOF} fill={shine} />
      <path d={FOOT} fill={shine} />
      <circle cx="18" cy="32.7" r="1.7" fill={shine} />
      <circle cx="18" cy="16" r="7.5" fill={shine} stroke={NIGHT} />
      <path d={CROWN} fill={NIGHT} />
    </>
  );
}

const ORNAMENT: Record<Tier, () => ReactNode> = {
  0: () => <path d={CAPS} className={styles.caps} />,
  1: Bronze,
  2: Silver,
  3: Gold,
};

function Body({ total, tier }: Pick<DayCount, "total" | "tier">) {
  const lit = light(total);
  return (
    <>
      <path d={FULL} className={styles.paper} />
      {lit && <path d={lit} className={styles.light} />}
      <path
        d={tier === GOLD ? "M3 10h30M3 22h30" : "M3 12h30M3 20h30"}
        className={tier === GOLD ? styles.goldRibs : styles.ribs}
      />
    </>
  );
}

export function Lantern({ total, uncertain, tier }: Pick<DayCount, "total" | "uncertain" | "tier">) {
  const unsure = total > 0 && uncertain === total;
  const Ornament = ORNAMENT[tier];
  return (
    <svg className={styles.lantern} width="36" height="44" viewBox="0 -6 36 44" aria-hidden="true">
      {unsure ? <path d={OUTLINE} className={styles.outline} /> : <Body total={total} tier={tier} />}
      <Ornament />
    </svg>
  );
}
