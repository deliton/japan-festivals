import type { Lang } from "@/lib/dates";
import { APP } from "./copy";
import styles from "./app-page.module.css";
import { placeLights, type Venue } from "./lights";

const SIZE = { width: 300, height: 300, margin: 30 };

interface Props {
  venues: readonly Venue[];
  picked: { lat: number | null; lon: number | null } | null;
  lang: Lang;
}

export function LightsMap({ venues, picked, lang }: Props) {
  const words = APP[lang].map;
  const lights = placeLights(venues, SIZE);
  const chosen = lights[venues.findIndex(({ lat, lon }) => lat === picked?.lat && lon === picked?.lon)];
  return (
    <svg
      viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
      width={SIZE.width}
      height={SIZE.height}
      role="img"
      aria-label={words.lights}
      className={styles.lights}
    >
      <text x="16" y="34" className={styles.city}>
        {words.city}
      </text>
      <path
        d="M276 40V20M270.5 26L276 19L281.5 26"
        fill="none"
        stroke="#aeb8cc"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {lights.map(({ x, y, events }) => (
        <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
          <circle r={11 + 2 * Math.min(events, 6)} fill="#ffc857" opacity="0.18" />
          <path d="M-3-8.5H3V8.5H-3Z" fill="#0b1020" />
          <ellipse rx="6" ry="7" fill="#ffc857" />
          <path d="M-5.5-2.5H5.5M-5.5 2.5H5.5" stroke="#b4320f" />
        </g>
      ))}
      {chosen && <circle cx={chosen.x} cy={chosen.y} r="17" fill="none" stroke="#f2f5fa" strokeWidth="2.5" />}
    </svg>
  );
}
