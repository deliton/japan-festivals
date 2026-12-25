import type { Metadata } from "next";
import type { Lang } from "./dates";
import type { EventSummary } from "./types";

export type Addressed = Pick<EventSummary, "slug_ja" | "slug_en">;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const SITE = {
  ja: {
    name: "よいび",
    title: "よいび - 祭りと花火",
    description: "近くの祭りと花火を、日程の確かさとあわせて探せます。",
  },
  en: {
    name: "Yoibi",
    title: "Yoibi: Matsuri & Fireworks",
    description: "Find matsuri and fireworks in Japan, and see how certain each date is.",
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
