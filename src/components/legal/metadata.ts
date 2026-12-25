import type { Metadata } from "next";
import type { Lang } from "@/lib/dates";
import { alternates } from "@/lib/site";
import type { Force } from "./in-force";
import type { PrivacyCopy } from "./privacy-copy";

export function privacyMetadata(lang: Lang, copy: Record<Lang, PrivacyCopy>, force: Force, path: string): Metadata {
  const { title, description } = copy[lang];
  return { title, description, alternates: alternates(lang, path), robots: { index: force !== null, follow: true } };
}
