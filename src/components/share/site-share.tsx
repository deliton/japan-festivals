import type { Lang } from "@/lib/dates";
import { HOME } from "../home/copy";
import { SHARE } from "./copy";
import { Lines, type Pictured, shareImage } from "./card";

interface Said {
  headline: readonly string[];
  text: string;
}

const sizeOf = (lines: readonly string[]): number => {
  const longest = Math.max(
    ...lines.map((line) =>
      Array.from(line, (letter) => (letter > "\u00ff" ? 2 : 1.05)).reduce<number>((sum, size) => sum + size, 0),
    ),
  );
  return Math.min(62, Math.floor(1010 / longest));
};

export function wordsShare(picture: Pictured, { headline, text }: Said, lang: Lang): Promise<Response> {
  return shareImage({
    ...picture,
    lang,
    texts: [...headline, text],
    children: (
      <Lines>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: sizeOf(headline),
            fontWeight: 900,
            lineHeight: 1.35,
          }}
        >
          {headline.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
        <div style={{ display: "flex", color: "#4a5369", fontSize: 30, lineHeight: 1.5 }}>{text}</div>
      </Lines>
    ),
  });
}

export const siteShare = (picture: Pictured, lang: Lang): Promise<Response> =>
  wordsShare(picture, { headline: HOME[lang].headline, text: SHARE[lang].site }, lang);
