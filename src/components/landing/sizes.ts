import type { EventImage } from "@/lib/types";

const WIDTHS = [640, 1280, 1920] as const;

export type PhotoWidth = (typeof WIDTHS)[number];

export const photoAt = (url: string, width: PhotoWidth): string => url.replace(/1280(?=\.webp$)/, `${width}`);

export function photoSet({ url }: Pick<EventImage, "url">, least: PhotoWidth, most: PhotoWidth): string {
  return WIDTHS.filter((width) => width >= least && width <= most)
    .map((width) => `${photoAt(url, width)} ${width}w`)
    .join(", ");
}
