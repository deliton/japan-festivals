import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/dates";
import { database } from "@/lib/db";
import { indexableEvents } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";

export const generateSitemaps = async () => LANGS.map((id) => ({ id }));

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const lang = await id;
  const entry = (path: string, checked?: string) => ({
    url: `${SITE_URL}/${lang}${path}`,
    lastModified: checked,
    alternates: { languages: { ja: `${SITE_URL}/ja${path}`, en: `${SITE_URL}/en${path}` } },
  });
  return [entry(""), ...indexableEvents(database()).map((event) => entry(`/events/${event.id}`, event.checked_on))];
}
