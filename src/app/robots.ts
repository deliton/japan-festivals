import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";

const DATA = ["/api/", "/data/"];
const FILTERED = ["calendar?", "calendar/*?", "list?", "list/count", "map?"];
const FORMS = ["report?", "photos/send?", "organisers?"];
const ASKED_BY_PEOPLE = ["ChatGPT-User", "Claude-User", "Perplexity-User"];
const TRAINING = ["ClaudeBot", "GPTBot"];
const READ_AS_ONE_TEXT = ["events/", "map/points"];
const SECONDS_BETWEEN_PAGES = 5;

const inBothLanguages = (paths: readonly string[]): string[] =>
  LANGS.flatMap((lang) => paths.map((path) => `/${lang}/${path}`));

export default function robots(): MetadataRoute.Robots {
  const closed = [...DATA, ...inBothLanguages([...FILTERED, ...FORMS])];
  return {
    rules: [
      { userAgent: "*", disallow: closed },
      { userAgent: ASKED_BY_PEOPLE, disallow: DATA },
      {
        userAgent: TRAINING,
        disallow: [...closed, ...inBothLanguages(READ_AS_ONE_TEXT)],
        crawlDelay: SECONDS_BETWEEN_PAGES,
      },
      { userAgent: "AhrefsBot", disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap-index.xml`,
  };
}
