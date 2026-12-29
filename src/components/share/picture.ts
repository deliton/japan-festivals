import type { Lang } from "@/lib/dates";
import { imageLabel } from "@/lib/text";
import type { EventImage, EventSummary } from "@/lib/types";
import { COVER_ART } from "../art/covers";
import { type Motif, motifOf } from "../art/motifs";
import { schemeOf } from "../event/cover";
import { EVENT_PAGE } from "../event-page/copy";
import { type Pictured, PICTURE_SIZE } from "./card";
import { SHARE } from "./copy";
import { photoPicture } from "./photo";

type Scheme = ReturnType<typeof schemeOf>;

const COLORS: Record<Scheme, readonly [string, string, string]> = {
  night: ["#141b2e", "#ff8a63", "#f2f5fa"],
  sparks: ["#141b2e", "#9db1ff", "#f2f5fa"],
  tint: ["#fbe5dd", "#b4320f", "#141b2e"],
};

function coverPicture(motif: Motif, scheme: Scheme): string {
  const { width, height } = PICTURE_SIZE;
  const shown = Math.round((300 * width) / height);
  const art = COVER_ART[motif].replace(/var\(--c([012])\)/g, (_, index: string) => COLORS[scheme][Number(index)] ?? "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${200 - shown / 2} 0 ${shown} 300"><rect width="400" height="300" fill="${COLORS[scheme][0]}"/>${art}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export const lanterns = (lang: Lang): Pictured => ({
  picture: coverPicture("lantern", "night"),
  label: EVENT_PAGE[lang].illustration,
  credit: "",
});

const creditOf = ({ author, licence, credit_line }: EventImage, lang: Lang): string =>
  credit_line ?? `${SHARE[lang].photo}${author} / ${licence}`;

interface Subject {
  event: EventSummary;
  images: readonly EventImage[];
}

export async function pictureOf({ event, images }: Subject, lang: Lang): Promise<Pictured> {
  const [image] = images;
  const picture = image && image.kind !== "illustration" ? await photoPicture(image, PICTURE_SIZE) : null;
  if (image && picture) return { picture, label: imageLabel(image, event, lang) ?? "", credit: creditOf(image, lang) };
  return {
    picture: coverPicture(motifOf(event), schemeOf(event)),
    label: EVENT_PAGE[lang].illustration,
    credit: "",
  };
}
