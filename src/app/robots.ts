import type { MetadataRoute } from "next";
import { sitemapAddresses } from "./_data/sitemap-parts";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/data/"] },
    sitemap: sitemapAddresses(),
  };
}
