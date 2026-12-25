import type { EventType } from "@/lib/types";

const TORII = [
  "M1 2.6Q12 5.8 23 2.6L22.4 6.6Q12 9.2 1.6 6.6Z",
  "M2.8 11h18.4v3H2.8z",
  "M10.6 7.4h2.8v4h-2.8z",
  "M5.6 7.6H8.8L8.2 22.5H4.6ZM15.2 7.6H18.4L19.4 22.5H15.8Z",
].join("");

const TRAILS = [
  "M10.46 7.68Q8.5 4 5 4",
  "M13.54 7.68Q15.5 4 19 4",
  "M9.76 9.22Q6.9 7.5 1.8 11",
  "M14.24 9.22Q17.1 7.5 22.2 11",
  "M10.68 10.65Q9 10.75 6 17.5",
  "M13.32 10.65Q15 10.75 18 17.5",
  "M12 7.2V1.8",
  "M12 23V14",
].join("");

const SPARKS = "M5 4h.01M19 4h.01M1.8 11h.01M22.2 11h.01M6 17.5h.01M18 17.5h.01M12 1.8h.01";

function Burst() {
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round">
      <path d={TRAILS} strokeWidth="1.7" />
      <path d={SPARKS} strokeWidth="3.4" />
    </g>
  );
}

export function TypeIcon({ type, size = 17 }: { type: EventType; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      overflow="visible"
      aria-hidden="true"
      color={type === "fireworks" ? "var(--fireworks)" : "var(--matsuri)"}
    >
      {type === "fireworks" ? <Burst /> : <path d={TORII} fill="currentColor" />}
    </svg>
  );
}
