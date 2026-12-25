const MATSURI = "var(--matsuri)";
const INK = "var(--ink)";
const GROUND = "var(--ground)";
const LINE = "var(--line)";
const ROOF_LANTERNS = [136, 164, 192, 220, 248, 276];
const DOORS = [146, 188, 230];
const WHEELS = [136, 264];

function Dust() {
  return (
    <>
      <rect x="20" y="244" width="360" height="6" rx="3" fill={LINE} />
      <circle cx="62" cy="228" r="18" fill={LINE} />
      <circle cx="88" cy="236" r="12" fill={LINE} />
      <circle cx="40" cy="238" r="9" fill={LINE} />
      <circle cx="322" cy="232" r="16" fill={LINE} />
      <circle cx="346" cy="240" r="9" fill={LINE} />
    </>
  );
}

function Danjiri() {
  return (
    <g transform="translate(206 150) rotate(-74) scale(.82) translate(-200 -160)">
      <path d="M96 92Q200 28 304 92L292 108Q200 62 108 108Z" fill={MATSURI} />
      <path d="M122 116Q200 78 278 116Z" fill={INK} />
      <rect x="118" y="118" width="164" height="30" fill={INK} />
      {ROOF_LANTERNS.map((x) => (
        <circle key={x} cx={x} cy="133" r="7" fill={MATSURI} />
      ))}
      <rect x="104" y="150" width="192" height="14" fill={MATSURI} />
      <rect x="128" y="164" width="144" height="58" fill={INK} />
      {DOORS.map((x) => (
        <rect key={x} x={x} y="176" width="24" height="46" fill={GROUND} />
      ))}
      <rect x="96" y="222" width="208" height="20" fill={MATSURI} />
      {WHEELS.map((x) => (
        <circle key={x} cx={x} cy="250" r="30" fill={INK} />
      ))}
      {WHEELS.map((x) => (
        <circle key={x} cx={x} cy="250" r="10" fill={MATSURI} />
      ))}
    </g>
  );
}

function FallenLantern({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <rect x="-10" y="-22" width="20" height="7" fill={INK} />
      <rect x="-17" y="-16" width="34" height="34" rx="15" fill={MATSURI} />
      <path d="M-15 -4H15M-15 7H15" stroke={GROUND} strokeWidth="3" />
      <rect x="-10" y="17" width="20" height="7" fill={INK} />
    </g>
  );
}

interface Props {
  width: number;
  height: number;
  className?: string | undefined;
}

export function TippedDanjiri({ width, height, className }: Props) {
  return (
    <svg width={width} height={height} viewBox="0 0 400 270" className={className} aria-hidden="true">
      <Dust />
      <Danjiri />
      <circle cx="346" cy="214" r="28" fill={INK} />
      <circle cx="346" cy="214" r="11" fill={MATSURI} />
      <FallenLantern transform="translate(52 206) rotate(-58)" />
      <FallenLantern transform="translate(304 226) rotate(82)" />
      <path
        d="M352 172q18 4 26 20M330 160q10-6 22-2M70 78q-18 8-24 26M96 60q-10 2-18 10"
        fill="none"
        stroke="var(--muted)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
