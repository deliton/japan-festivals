import type { Lang } from "@/lib/dates";
import { eventName, imageLabel } from "@/lib/text";
import { isCopy, thumb, type ThumbWidth } from "../event/thumb";
import { EVENT_PAGE } from "./copy";
import type { EventDetail, EventSummary, EventImage } from "@/lib/types";

const WIDTHS: readonly ThumbWidth[] = [500, 960];
const COPY_WIDTHS: readonly ThumbWidth[] = [640];

export function sourceSet({ url, width }: Pick<EventImage, "url" | "width">): string | undefined {
  const smaller = (isCopy(url) ? COPY_WIDTHS : WIDTHS).filter((size) => size < width && thumb(url, size) !== url);
  if (smaller.length === 0) return undefined;
  return [...smaller.map((size) => `${thumb(url, size)} ${size}w`), `${url} ${width}w`].join(", ");
}

export function photoName(image: EventImage, event: EventSummary, lang: Lang): string {
  const caption = lang === "ja" ? image.caption_ja : image.caption_en;
  if (caption) return caption;
  if (image.kind === "place") return lang === "en" && event.place_en ? event.place_en : event.place_ja;
  return image.kind === "illustration" ? EVENT_PAGE[lang].illustration : eventName(event, lang);
}

export function photoText(image: EventImage, event: EventSummary, lang: Lang): string {
  const label = imageLabel(image, event, lang);
  const name = photoName(image, event, lang);
  return label && label !== name ? `${label}${EVENT_PAGE[lang].colon}${name}` : name;
}

export const showsEvent = ({ images }: EventDetail): boolean =>
  images.some(({ kind }) => ["event", "organiser", "visitor"].includes(kind));

export const needsCover = ({ images }: EventDetail): boolean => images.every(({ kind }) => kind === "place");
