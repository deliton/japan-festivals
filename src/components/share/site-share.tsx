import type { ImageResponse } from "next/og";
import type { Lang } from "@/lib/dates";
import { SITE } from "@/lib/site";
import { EVENT_PAGE } from "../event-page/copy";
import { HOME } from "../home/copy";
import { COVER_SIZE, Lines, shareImage } from "./card";
import { coverPicture } from "./picture";

export function siteShare(lang: Lang): Promise<ImageResponse> {
  const { title } = HOME[lang];
  const { description } = SITE[lang];
  return shareImage({
    picture: coverPicture("lantern", "night", COVER_SIZE),
    label: EVENT_PAGE[lang].illustration,
    lang,
    texts: [title, description],
    children: (
      <Lines>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 900, lineHeight: 1.35 }}>{title}</div>
        <div style={{ display: "flex", color: "#4a5369", fontSize: 32, lineHeight: 1.5 }}>{description}</div>
      </Lines>
    ),
  });
}
