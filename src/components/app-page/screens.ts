import type { Lang } from "@/lib/dates";

export type ScreenKey = "list" | "calendar" | "map";

interface Screen {
  key: ScreenKey;
  picture: Record<Lang, string> | null;
}

export const SCREEN_SIZE = { width: 1206, height: 2622 };

export const SCREENS: readonly Screen[] = [
  { key: "list", picture: null },
  { key: "calendar", picture: null },
  { key: "map", picture: null },
];

export const EXAMPLE_PLACES = [
  { slot: 0, ja: "垂水駅", en: "Tarumi Station", lat: 34.63, lon: 135.05 },
  { slot: 1, ja: "新長田駅", en: "Shin-Nagata Station", lat: 34.66, lon: 135.14 },
  { slot: 2, ja: "三ノ宮駅", en: "Sannomiya Station", lat: 34.69, lon: 135.2 },
] as const;
