import { sitemapAddresses } from "../_data/sitemap-parts";

export const revalidate = 3600;

export function GET() {
  const parts = sitemapAddresses().map((address) => `<sitemap><loc>${address}</loc></sitemap>`);
  const text = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${parts.join("\n")}
</sitemapindex>
`;
  return new Response(text, { headers: { "Content-Type": "application/xml" } });
}
