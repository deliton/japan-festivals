import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";
import { sitePages } from "./_data/site-pages";

export const generateSitemaps = async () => LANGS.map((id) => ({ id }));

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const lang = await id;
  return sitePages().map(({ path, checked }) => ({
    url: `${SITE_URL}/${lang}${path}`,
    lastModified: checked,
    alternates: {
      languages: { ja: `${SITE_URL}/ja${path}`, en: `${SITE_URL}/en${path}`, "x-default": `${SITE_URL}/ja${path}` },
    },
  }));
}
