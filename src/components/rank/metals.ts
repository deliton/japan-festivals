import type { Rank, Tier } from "@/lib/types";

export const NIGHT = "#141b2e";

interface Metal {
  fill: string;
  line: string;
  medal: string;
  crest: string;
}

export const METAL: Record<Rank, Metal> = {
  1: {
    fill: "#edb68c",
    line: "#8a4b22",
    medal: "M20 10L28 20L20 30L12 20Z",
    crest: "M26 -2.5L31.2 4L26 10.5L20.8 4Z",
  },
  2: {
    fill: "#e6ebf1",
    line: "#5f6e82",
    medal: "M14 13L19.6 20L14 27L8.4 20ZM26 13L31.6 20L26 27L20.4 20Z",
    crest: "M21 -2L25.8 4L21 10L16.2 4ZM31 -2L35.8 4L31 10L26.2 4Z",
  },
  3: {
    fill: "#f6d36b",
    line: "#8a6100",
    medal: "M10 26L8.5 13.5L15 18.5L20 10L25 18.5L31.5 13.5L30 26ZM10 27.5h20v3.5h-20Z",
    crest: "M19 8L17 -3L22.5 1.5L26 -5L29.5 1.5L35 -3L33 8Q26 5.5 19 8Z",
  },
};

const CLASS = { 1: "bronze", 2: "silver", 3: "gold" } as const;

export const metalClass = (styles: Readonly<Record<string, string>>, tier: Tier): string | undefined =>
  tier ? styles[CLASS[tier]] : undefined;
