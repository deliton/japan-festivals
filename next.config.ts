import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { globalNotFound: true },
  outputFileTracingIncludes: { "/**": ["./db/yoibi.sqlite", "./public/data/manifest.json"] },
  async headers() {
    return [
      ...(process.env.YOIBI_NOINDEX
        ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]
        : []),
      {
        source: "/data/:file(.*\\.gz)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    return [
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
