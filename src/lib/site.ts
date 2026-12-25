import type { Metadata } from "next";
import type { Lang } from "./dates";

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

export function alternates(lang: Lang, path: string): Metadata["alternates"] {
  return {
    canonical: `/${lang}${path}`,
    languages: { ja: `/ja${path}`, en: `/en${path}`, "x-default": `/ja${path}` },
  };
}
