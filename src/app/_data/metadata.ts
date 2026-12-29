import type { Metadata } from "next";
import type { Lang } from "@/lib/dates";
import { alternates, pageGraph, type PageText } from "@/lib/site";

export function pageMetadata(lang: Lang, path: string, text: PageText, listed = true): Metadata {
  const { title, description } = text;
  return {
    title,
    description,
    alternates: alternates(lang, path),
    openGraph: pageGraph(lang, text, `/${lang}${path}`),
    ...(listed ? {} : { robots: { index: false, follow: true } }),
  };
}
