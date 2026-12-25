import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/data/"] },
    sitemap: [`${SITE_URL}/sitemap/ja.xml`, `${SITE_URL}/sitemap/en.xml`],
  };
}
