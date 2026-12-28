import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { sitemapParts } from "./_data/sitemap-parts";

export const revalidate = 3600;

export const generateSitemaps = async () => sitemapParts().map(({ id }) => ({ id }));

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const wanted = await id;
  return sitemapParts()
    .filter((part) => part.id === wanted)
    .flatMap(({ lang, pages }) =>
      pages.map(({ paths, checked }) => ({
        url: `${SITE_URL}${paths[lang]}`,
        lastModified: checked,
        alternates: {
          languages: {
            ja: `${SITE_URL}${paths.ja}`,
            en: `${SITE_URL}${paths.en}`,
            "x-default": `${SITE_URL}${paths.ja}`,
          },
        },
      })),
    );
}
