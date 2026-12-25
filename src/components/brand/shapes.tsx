import { INK } from "./colors";

const ROUND = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const line = (d: string, color: string, width: number) => ({
  d,
  fill: "none",
  stroke: color,
  strokeWidth: width,
  ...ROUND,
});

export const blob = (d: string, color: string, width: number) => ({ ...line(d, color, width), fill: color });

interface OutlinedProps {
  d: string;
  color: string;
  width: number;
  outline: number;
}

export function OutlinedLine({ d, color, width, outline }: OutlinedProps) {
  return (
    <>
      <path {...line(d, INK, outline)} />
      <path {...line(d, color, width)} />
    </>
  );
}

export function OutlinedBlob({ d, color, width, outline }: OutlinedProps) {
  return (
    <>
      <path {...blob(d, INK, outline)} />
      <path {...blob(d, color, width)} />
    </>
  );
}
