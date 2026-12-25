import type { Lang } from "@/lib/dates";

export const TILES = "https://tiles.openfreemap.org/planet";

export const pointsAddress = (lang: Lang, search: string): string => `/${lang}/map/points${search}`;
