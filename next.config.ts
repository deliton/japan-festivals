import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  htmlLimitedBots: /.*/,
  expireTime: 86_400,
  experimental: { globalNotFound: true },
  outputFileTracingIncludes: { "/**": ["./db/yoibi.sqlite"] },
  async headers() {
    return [
      ...(process.env.YOIBI_NOINDEX
        ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]
        : []),
      {
        source: "/data/:file(.*\\.gz)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/photos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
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
