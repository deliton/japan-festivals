const RING = "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0z";
const PIN = "M12 21s-7-6-7-11.5a7 7 0 0 1 14 0C19 15 12 21 12 21z";
const CALENDAR = "M6.5 5h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM3.5 10h17M8 3v4M16 3v4";

const PATHS = {
  search: "M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM16 16l4.5 4.5",
  place: `${PIN}M14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z`,
  place2: `${PIN}M10 8a2 2 0 1 1 3.6 1.2L10 13h4`,
  place3: `${PIN}M10 7h4l-2.2 2.6a2 2 0 1 1-1.8 2.9`,
  home: "M4 11 12 4l8 7M6 10v10h12V10",
  locate:
    "M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM12 2v4M12 18v4M2 12h4M18 12h4",
  close: "M6 6l12 12M18 6 6 18",
  check: "m5 12.5 4.5 4.5L19 7",
  previous: "m14.5 5-7 7 7 7",
  next: "m9.5 5 7 7-7 7",
  down: "m5 9.5 7 7 7-7",
  directions: "M12 2.8 21.2 12 12 21.2 2.8 12zM9 15v-3a1.5 1.5 0 0 1 1.5-1.5H15M13 8l2.5 2.5L13 13",
  filter: "M4 6h16M7 12h10M10 18h4",
  info: `${RING}M12 11v5M12 8h.01`,
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  calendar: CALENDAR,
  globe: `${RING}M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17`,
  document: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  camera: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  confirmed: `${RING}M8.5 12.5l2.5 2.5 4.5-5`,
  expected:
    "M20 11V8a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h3M4 10h16M8 3v4M16 3v4M13.500 16.500a3.500 3.500 0 0 1 6-1.500l1 1M20.500 13.500V16H18M20.500 19a3.500 3.500 0 0 1-6 0l-1-1M13.500 20.500V18H16",
  uncertain: `${RING}M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .900-1 1.700M12 16.500h.01`,
  month_only: `${CALENDAR}M8 15h.01M12 15h.01M16 15h.01`,
  cancelled: `${RING}M9 9l6 6M15 9l-6 6`,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, weight = 1.75 }: { name: IconName; size?: number; weight?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
