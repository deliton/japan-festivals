import { COVER_ART } from "../art/covers";
import type { Motif } from "../art/motifs";

type Scheme = "night" | "tint" | "sparks";

const COLORS: Record<Scheme, readonly [string, string, string]> = {
  night: ["#141b2e", "#ff8a63", "#f2f5fa"],
  sparks: ["#141b2e", "#9db1ff", "#f2f5fa"],
  tint: ["#fbe5dd", "#b4320f", "#141b2e"],
};

export function coverPicture(motif: Motif, scheme: Scheme, size: number): string {
  const art = COVER_ART[motif].replace(/var\(--c([012])\)/g, (_, index: string) => COLORS[scheme][Number(index)] ?? "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="50 0 300 300"><rect x="50" width="300" height="300" fill="${COLORS[scheme][0]}"/>${art}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
