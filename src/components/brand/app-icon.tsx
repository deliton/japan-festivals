import { VERMILION } from "./colors";
import { WINKING_FACE } from "./winking-face";

export function AppIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" aria-hidden="true">
      <rect width="1024" height="1024" fill={VERMILION} />
      <g transform="rotate(-9 512 570)">{WINKING_FACE}</g>
    </svg>
  );
}
