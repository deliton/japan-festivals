import type { NextConfig } from "next";

const FIRST_HOST = "yoibi.vercel.app";

function toTheSite() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site || new URL(site).host === FIRST_HOST) return [];
  const has = [{ type: "host" as const, value: FIRST_HOST }];
  return [{ source: "/:path*", has, destination: `${new URL(site).origin}/:path*`, permanent: true }];
}

const MADE_FOR_EACH_VISIT = [
  "/:lang(ja|en)/events/:slug",
  "/:lang(ja|en)/areas/:prefecture/:city((?!this-week|festivals|opengraph)[^/]+)",
  "/:lang(ja|en)/areas/:prefecture/:city/:ward((?!this-week)[^/]+)",
];

const config: NextConfig = {
  poweredByHeader: false,
  htmlLimitedBots: /.*/,
  expireTime: 7200,
  experimental: { globalNotFound: true },
  outputFileTracingIncludes: { "/**": ["./db/yoibi.sqlite"] },
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "Referrer-Policy", value: "strict-origin" }] },
      ...(process.env.YOIBI_NOINDEX
        ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]
        : []),
      {
        source: "/data/:file(.*\\.gz)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      ...MADE_FOR_EACH_VISIT.map((source) => ({
        source,
        missing: [{ type: "header" as const, key: "rsc" }],
        headers: [{ key: "Vercel-CDN-Cache-Control", value: "max-age=3600" }],
      })),
      {
        source: "/photos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
  async redirects() {
    return [
      ...toTheSite(),
      {
        source: "/",
        has: [{ type: "header", key: "accept-language", value: "en(.*)" }],
        destination: "/en",
        permanent: false,
      },
      { source: "/", destination: "/ja", permanent: false },
    ];
  },
};

export default config;
