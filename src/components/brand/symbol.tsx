import { INK, PINK, VERMILION } from "./colors";
import { FACE, KNOT } from "./face";
import { blob, line } from "./shapes";

export function Symbol({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="160 160 704 704" aria-hidden="true">
      <rect x="160" y="160" width="704" height="704" rx="176" fill={VERMILION} />
      <g transform="rotate(-9 512 570)">
        {FACE.map((shape) => (
          <path key={shape.d} {...shape} />
        ))}
        <circle {...KNOT} />
        <path {...line("M350 608Q404 530 458 608M566 608Q620 530 674 608", INK, 44)} />
        <ellipse cx="336" cy="680" rx="46" ry="30" fill={PINK} />
        <ellipse cx="688" cy="680" rx="46" ry="30" fill={PINK} />
        <path {...blob("M458 662Q512 682 566 662Q552 748 512 748Q472 748 458 662Z", INK, 22)} />
      </g>
    </svg>
  );
}
