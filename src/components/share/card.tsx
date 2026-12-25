import { unstable_cache } from "next/cache";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { SITE } from "@/lib/site";
import { Symbol } from "../brand/symbol";
import { shareFonts } from "./fonts";

export const SHARE_SIZE = { width: 1200, height: 630 };
export const SHARE_TYPE = "image/png";

const GROUND = "#f2f5f9";
const INK = "#141b2e";
export const COVER_SIZE = 534;
const HEADERS = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };
const RETRY = 60;

const shortenCache = unstable_cache(async () => RETRY, ["share-retry"], { revalidate: RETRY });

interface CardProps {
  picture: string;
  label: string;
  lang: Lang;
  children: ReactNode;
}

function Picture({ picture, label }: Pick<CardProps, "picture" | "label">) {
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: COVER_SIZE,
        height: COVER_SIZE,
        borderRadius: 24,
        overflow: "hidden",
      }}
    >
      <img src={picture} width={COVER_SIZE} height={COVER_SIZE} alt="" />
      {label && (
        <span
          style={{
            position: "absolute",
            left: 14,
            bottom: 14,
            padding: "2px 12px",
            borderRadius: 8,
            background: "#ffffff",
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

function Card({ picture, label, lang, children }: CardProps) {
  return (
    <div
      style={{
        display: "flex",
        gap: 48,
        width: "100%",
        height: "100%",
        padding: 48,
        background: GROUND,
        color: INK,
        fontFamily: "Zen",
        fontWeight: 700,
      }}
    >
      <Picture picture={picture} label={label} />
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 522 }}>
        {children}
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 30, fontWeight: 900 }}>
          <Symbol size={48} />
          {SITE[lang].name}
        </div>
      </div>
    </div>
  );
}

function Wordless({ picture }: Pick<CardProps, "picture">) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 96,
        width: "100%",
        height: "100%",
        background: GROUND,
      }}
    >
      <Picture picture={picture} label="" />
      <Symbol size={240} />
    </div>
  );
}

export function Lines({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>{children}</div>;
}

interface ShareProps extends CardProps {
  texts: readonly string[];
}

export async function shareImage({ texts, ...card }: ShareProps): Promise<ImageResponse> {
  const answer = await shareFonts([...texts, card.label, SITE[card.lang].name]);
  if ("missing" in answer) {
    const seconds = await shortenCache();
    const headers = {
      "Cache-Control": `public, max-age=${seconds}, s-maxage=${seconds}`,
      "X-Fonts-Missing": encodeURIComponent(answer.missing),
    };
    return new ImageResponse(<Wordless picture={card.picture} />, { ...SHARE_SIZE, headers });
  }
  return new ImageResponse(<Card {...card} />, { ...SHARE_SIZE, headers: HEADERS, fonts: answer.fonts });
}
