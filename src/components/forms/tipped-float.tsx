import styles from "./forms.module.css";

export function TippedFloat() {
  return (
    <svg width="200" height="135" viewBox="0 0 400 270" className={styles.tipped} aria-hidden="true">
      <rect x="20" y="244" width="360" height="6" rx="3" fill="var(--line)" />
      <circle cx="62" cy="228" r="18" fill="var(--line)" />
      <circle cx="88" cy="236" r="12" fill="var(--line)" />
      <circle cx="40" cy="238" r="9" fill="var(--line)" />
      <circle cx="322" cy="232" r="16" fill="var(--line)" />
      <circle cx="346" cy="240" r="9" fill="var(--line)" />
      <g transform="translate(206 150) rotate(-74) scale(.82) translate(-200 -160)">
        <path d="M96 92Q200 28 304 92L292 108Q200 62 108 108Z" fill="var(--matsuri)" />
        <path d="M122 116Q200 78 278 116Z" fill="var(--ink)" />
        <rect x="118" y="118" width="164" height="30" fill="var(--ink)" />
        <circle cx="136" cy="133" r="7" fill="var(--matsuri)" />
        <circle cx="164" cy="133" r="7" fill="var(--matsuri)" />
        <circle cx="192" cy="133" r="7" fill="var(--matsuri)" />
        <circle cx="220" cy="133" r="7" fill="var(--matsuri)" />
        <circle cx="248" cy="133" r="7" fill="var(--matsuri)" />
        <circle cx="276" cy="133" r="7" fill="var(--matsuri)" />
        <rect x="104" y="150" width="192" height="14" fill="var(--matsuri)" />
        <rect x="128" y="164" width="144" height="58" fill="var(--ink)" />
        <rect x="146" y="176" width="24" height="46" fill="var(--ground)" />
        <rect x="188" y="176" width="24" height="46" fill="var(--ground)" />
        <rect x="230" y="176" width="24" height="46" fill="var(--ground)" />
        <rect x="96" y="222" width="208" height="20" fill="var(--matsuri)" />
        <circle cx="136" cy="250" r="30" fill="var(--ink)" />
        <circle cx="264" cy="250" r="30" fill="var(--ink)" />
        <circle cx="136" cy="250" r="10" fill="var(--matsuri)" />
        <circle cx="264" cy="250" r="10" fill="var(--matsuri)" />
      </g>
      <circle cx="346" cy="214" r="28" fill="var(--ink)" />
      <circle cx="346" cy="214" r="11" fill="var(--matsuri)" />
      <g transform="translate(52 206) rotate(-58)">
        <rect x="-10" y="-22" width="20" height="7" fill="var(--ink)" />
        <rect x="-17" y="-16" width="34" height="34" rx="15" fill="var(--matsuri)" />
        <path d="M-15 -4H15M-15 7H15" stroke="var(--ground)" strokeWidth="3" />
        <rect x="-10" y="17" width="20" height="7" fill="var(--ink)" />
      </g>
      <g transform="translate(304 226) rotate(82)">
        <rect x="-10" y="-22" width="20" height="7" fill="var(--ink)" />
        <rect x="-17" y="-16" width="34" height="34" rx="15" fill="var(--matsuri)" />
        <path d="M-15 -4H15M-15 7H15" stroke="var(--ground)" strokeWidth="3" />
        <rect x="-10" y="17" width="20" height="7" fill="var(--ink)" />
      </g>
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
