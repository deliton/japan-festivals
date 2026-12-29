import { unstable_cache } from "next/cache";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import sharp from "sharp";
import type { Lang } from "@/lib/dates";
import { SITE } from "@/lib/site";
import { Symbol } from "../brand/symbol";
import { shareFonts } from "./fonts";

export const SHARE_SIZE = { width: 1200, height: 630 };
export const SHARE_TYPE = "image/jpeg";
export const PICTURE_SIZE = { width: 580, height: 630 };

const GROUND = "#f2f5f9";
const INK = "#141b2e";
const MUTED = "#4a5369";
const QUALITY = 86;
const KEPT = "public, max-age=3600, s-maxage=86400";
const RETRY = 60;

const shortenCache = unstable_cache(async () => RETRY, ["share-retry"], { revalidate: RETRY });

export interface Pictured {
  picture: string;
  label: string;
  credit: string;
}

interface CardProps extends Pictured {
  lang: Lang;
  children: ReactNode;
}

function Picture({ picture, label }: Pick<CardProps, "picture" | "label">) {
  return (
    <div style={{ display: "flex", position: "relative", ...PICTURE_SIZE }}>
      <img src={picture} {...PICTURE_SIZE} alt="" />
      {label && (
        <span
          style={{
            position: "absolute",
            left: 24,
            bottom: 24,
            maxWidth: 532,
            padding: "4px 14px",
            borderRadius: 8,
            background: "#ffffff",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

function Signature({ lang, credit }: Pick<CardProps, "lang" | "credit">) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 900 }}>
        <Symbol size={50} />
        {SITE[lang].name}
      </div>
      {credit && <div style={{ display: "flex", color: MUTED, fontSize: 17, lineHeight: 1.3 }}>{credit}</div>}
    </div>
  );
}

function Card({ picture, label, credit, lang, children }: CardProps) {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: GROUND,
        color: INK,
        fontFamily: "Zen",
        fontWeight: 700,
      }}
    >
      <Picture picture={picture} label={label} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: SHARE_SIZE.width - PICTURE_SIZE.width,
          padding: "40px 44px 32px 48px",
        }}
      >
        {children}
        <Signature lang={lang} credit={credit} />
      </div>
    </div>
  );
}

function Wordless({ picture }: Pick<CardProps, "picture">) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 190, width: "100%", height: "100%", background: GROUND }}>
      <Picture picture={picture} label="" />
      <Symbol size={240} />
    </div>
  );
}

export function Lines({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>{children}</div>;
}

async function light(image: ImageResponse, headers: Record<string, string>): Promise<Response> {
  const picture = await sharp(await image.arrayBuffer())
    .flatten({ background: GROUND })
    .jpeg({ quality: QUALITY })
    .toBuffer();
  return new Response(new Uint8Array(picture), { headers: { "Content-Type": SHARE_TYPE, ...headers } });
}

interface ShareProps extends CardProps {
  texts: readonly string[];
}

export async function shareImage({ texts, ...card }: ShareProps): Promise<Response> {
  const answer = await shareFonts([...texts, card.label, card.credit, SITE[card.lang].name]);
  if ("missing" in answer) {
    const seconds = await shortenCache();
    return light(new ImageResponse(<Wordless picture={card.picture} />, SHARE_SIZE), {
      "Cache-Control": `public, max-age=${seconds}, s-maxage=${seconds}`,
      "X-Fonts-Missing": encodeURIComponent(answer.missing),
    });
  }
  return light(new ImageResponse(<Card {...card} />, { ...SHARE_SIZE, fonts: answer.fonts }), {
    "Cache-Control": KEPT,
  });
}
