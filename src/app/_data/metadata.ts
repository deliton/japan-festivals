import type { Metadata } from "next";
import type { Lang } from "@/lib/dates";
import { alternates, pageGraph } from "@/lib/site";

interface PageText {
  title: string;
  description: string;
}

export function pageMetadata(lang: Lang, path: string, { title, description }: PageText, listed = true): Metadata {
  return {
    title,
    description,
    alternates: alternates(lang, path),
    openGraph: pageGraph(lang, { title, description }, `/${lang}${path}`),
    ...(listed ? {} : { robots: { index: false, follow: true } }),
  };
}
