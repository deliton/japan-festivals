import type { MetadataRoute } from "next";
import { type Lang, LANGS } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";
import { sitePages } from "./_data/site-pages";

export const revalidate = 3600;

export const generateSitemaps = async () => LANGS.map((id) => ({ id }));

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const lang = (await id) as Lang;
  return sitePages().map(({ paths, checked }) => ({
    url: `${SITE_URL}${paths[lang]}`,
    lastModified: checked,
    alternates: {
      languages: {
        ja: `${SITE_URL}${paths.ja}`,
        en: `${SITE_URL}${paths.en}`,
        "x-default": `${SITE_URL}${paths.ja}`,
      },
    },
  }));
}
