import { motifOf } from "../art/covers";
import styles from "./cover.module.css";
import type { CardEvent } from "./types";

type Scheme = "night" | "tint" | "sparks";

export function schemeOf(event: Pick<CardEvent, "id" | "motif" | "type">): Scheme {
  if (motifOf(event) === "fireworks" || event.type === "fireworks") return "sparks";
  return event.id % 2 === 0 ? "night" : "tint";
}

export function Cover({ event }: { event: Pick<CardEvent, "id" | "motif" | "type"> }) {
  return (
    <svg
      className={`${styles.art} ${styles[schemeOf(event)]}`}
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <use href={`/art/covers.svg#${motifOf(event)}`} width="400" height="300" />
    </svg>
  );
}
