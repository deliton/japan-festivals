import type { Metadata } from "next";
import type { Lang } from "./dates";
import type { EventSummary } from "./types";

export type Addressed = Pick<EventSummary, "slug_ja" | "slug_en">;

const hosted = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || (hosted ? `https://${hosted}` : "http://localhost:3000");

export const X_ACCOUNT = "yoibiapp";

export const SITE = {
  ja: {
    name: "よいび",
    fullName: "よいび 祭りと花火",
    title: "よいび｜日本の祭り・花火の日程と地図",
    description: "近くの祭りと花火を、日程の確かさとあわせて探せます。",
    summary:
      "祭りと花火を、地域、日付、地図、カレンダーから探せます。日程が発表されたものか、例年の見込みか、まだ確認できていないかを一件ごとに示します。",
  },
  en: {
    name: "Yoibi",
    fullName: "Yoibi, festivals and fireworks in Japan",
    title: "Yoibi: matsuri and fireworks in Japan, dates and map",
    description: "Find matsuri and fireworks in Japan, and see how certain each date is.",
    summary:
      "Find matsuri and fireworks in Japan by area, date, map and calendar. Each one says whether its date is announced, expected from other years or not confirmed yet.",
  },
} as const;

export type Paths = Record<Lang, string>;

export const bothLanguages = (path: string): Paths => ({ ja: `/ja${path}`, en: `/en${path}` });

export const pathOfSlug = (slug: string, lang: Lang): string => `/${lang}/events/${encodeURIComponent(slug)}`;

export const eventPaths = ({ slug_ja, slug_en }: Addressed): Paths => ({
  ja: pathOfSlug(slug_ja, "ja"),
  en: pathOfSlug(slug_en, "en"),
});

export const eventPath = (event: Addressed, lang: Lang): string => eventPaths(event)[lang];

export function isCurrentAddress(event: Addressed, address: string, lang: Lang): boolean {
  const current = event[`slug_${lang}`];
  return address === current || address === encodeURIComponent(current);
}

export function alternates(lang: Lang, path: string | Paths): Metadata["alternates"] {
  const paths = typeof path === "string" ? bothLanguages(path) : path;
  return { canonical: paths[lang], languages: { ...paths, "x-default": paths.ja } };
}

export interface SharePicture {
  url: string;
  alt: string;
}

export interface PageText {
  title: string;
  description: string;
  picture?: SharePicture | undefined;
}

export function openGraph(
  lang: Lang,
  text: PageText,
  url: string,
  type: "website" | "article" = "website",
): Metadata["openGraph"] {
  const { title, description } = text;
  const locale = lang === "ja" ? "ja_JP" : "en_US";
  return { title, description, url, type, locale, siteName: SITE[lang].fullName };
}

export function pageGraph(lang: Lang, text: PageText, url: string): Metadata["openGraph"] {
  const picture = text.picture ?? { url: `/${lang}/opengraph-image/home`, alt: SITE[lang].title };
  return { ...openGraph(lang, text, url), images: [{ ...picture, width: 1200, height: 630 }] };
}
