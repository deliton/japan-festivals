import type { EventSummary } from "@/lib/types";

export const COVERS = "/art/covers.svg?v=2";

const MOTIFS = [
  "mikoshi",
  "danjiri",
  "futon_daiko",
  "lion_dance",
  "bon_dance",
  "sea_procession",
  "fire",
  "lantern",
  "tanabata",
  "summer_night",
  "kagura",
  "ebisu",
  "setsubun",
  "fireworks",
  "general",
] as const;

export type Motif = (typeof MOTIFS)[number];

export const motifOf = ({ motif, type }: Pick<EventSummary, "motif" | "type">): Motif =>
  MOTIFS.find((known) => known === motif) ?? (type === "fireworks" ? "fireworks" : "general");
