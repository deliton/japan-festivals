import { type Lang, LANGS } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";
import { type SitePage, siteParts } from "./site-pages";

interface SitemapPart {
  id: string;
  lang: Lang;
  pages: SitePage[];
}

export function sitemapParts(): SitemapPart[] {
  const parts = siteParts();
  return LANGS.flatMap((lang) => parts.map((pages, index) => ({ id: `${lang}-${index + 1}`, lang, pages })));
}

export const sitemapAddresses = (): string[] => sitemapParts().map(({ id }) => `${SITE_URL}/sitemap/${id}.xml`);
