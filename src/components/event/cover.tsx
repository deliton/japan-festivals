import type { Art } from "../art/covers";
import { COVERS, motifOf } from "../art/motifs";
import styles from "./cover.module.css";
import type { CardEvent } from "./types";

type Scheme = "night" | "tint" | "sparks";

export function schemeOf(event: Pick<CardEvent, "id" | "motif" | "type">): Scheme {
  if (motifOf(event) === "fireworks" || event.type === "fireworks") return "sparks";
  return event.id % 2 === 0 ? "night" : "tint";
}

export function Picture({ art, scheme }: { art: Art; scheme: Scheme }) {
  return (
    <svg
      className={`${styles.art} ${styles[scheme]}`}
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <use href={`${COVERS}#${art}`} width="400" height="300" />
    </svg>
  );
}

export function Cover({ event }: { event: Pick<CardEvent, "id" | "motif" | "type"> }) {
  return <Picture art={motifOf(event)} scheme={schemeOf(event)} />;
}
