import { Mascot } from "../brand/mascot";
import styles from "./trouble.module.css";

const STARS = "M34 74h.01M92 58h.01M150 78h.01M214 62h.01M262 84h.01M330 66h.01M306 104h.01M120 96h.01";
const HOUSES = "M0 176V150l22-14 22 14v8h20v-14l26-16 26 16v14h96v-16l24-14 24 14v10h22v-20l28-18 28 18v38z";
const LANTERNS = [
  { x: 52, y: 30, colour: "#ff8a63" },
  { x: 122, y: 38, colour: "#ffc857" },
  { x: 196, y: 40, colour: "#ff8a63" },
  { x: 268, y: 36, colour: "#ffc857" },
  { x: 330, y: 27, colour: "#ff8a63" },
];

function Lantern({ x, y, colour }: (typeof LANTERNS)[number]) {
  return (
    <g transform={`translate(${x} ${y})`} className={styles.lantern}>
      <circle cy="13" r="21" fill={colour} opacity="0.18" className={styles.glow} />
      <path d="M-4 0h8v3h-8zM-4 23h8v3h-8z" fill="#0c1120" />
      <ellipse cy="13" rx="11" ry="10.5" fill={colour} />
      <path
        d="M-10 9.500Q0 11.500 10 9.500M-10 16.500Q0 18.500 10 16.500"
        fill="none"
        stroke="#141b2e"
        strokeWidth="1.2"
        opacity="0.45"
      />
    </g>
  );
}

function PaperMap() {
  return (
    <g transform="translate(158 88) rotate(5)">
      <path d="M0 12 42 0v84L0 96z" fill="#fff6ec" />
      <path d="M42 0l42 12v84L42 84z" fill="#d3dae6" />
      <path d="M84 12 126 0v64l-16 24.500L84 96z" fill="#fff6ec" />
      <path d="M126 64l-22 4 6 20.500z" fill="#aeb8cc" />
      <path d="M0 66Q22 56 42 62v22L0 96z" fill="#cbd9ea" />
      <path d="M42 62Q62 72 84 66v30L42 84z" fill="#a9bbd3" />
      <path d="M10 30 42 20l42 20 34-14M22 6.500 30 58M100 8 96 62" fill="none" stroke="#aeb8cc" strokeWidth="2.5" />
      <path
        d="M14 50Q30 34 46 46T80 46"
        fill="none"
        stroke="#b4320f"
        strokeWidth="3"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />
      <path
        d="M96 62s-13-11-13-21a13 13 0 0 1 26 0c0 10-13 21-13 21z"
        fill="#b4320f"
        stroke="#fff6ec"
        strokeWidth="2"
      />
      <path
        d="M92.500 37.500a3.600 3.600 0 1 1 5 3.300c-1 .5-1.500 1.200-1.500 2.400M96 47h.01"
        fill="none"
        stroke="#fff6ec"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </g>
  );
}

export function TroubleArt() {
  return (
    <svg viewBox="0 0 360 212" className={styles.art} aria-hidden="true">
      <rect width="360" height="212" rx="16" fill="#141b2e" />
      <path d={STARS} stroke="#aeb8cc" strokeWidth="2.4" strokeLinecap="round" />
      <path d={HOUSES} transform="translate(0 4)" fill="#222b44" />
      <path d="M22 158h8v8h-8zM86 148h8v8h-8zM232 150h8v8h-8zM306 142h8v8h-8z" fill="#ffc857" opacity="0.8" />
      <path d="M0 178Q90 162 180 172t180-4v28a16 16 0 0 1-16 16H16a16 16 0 0 1-16-16z" fill="#37425f" />
      <path d="M0 24Q90 44 196 40T360 18" fill="none" stroke="#aeb8cc" strokeWidth="1.500" />
      {LANTERNS.map((lantern) => (
        <Lantern key={lantern.x} {...lantern} />
      ))}
      <PaperMap />
      <g transform="translate(30 72)">
        <Mascot size={130} />
      </g>
    </svg>
  );
}
