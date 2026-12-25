import { COVER_ART } from "@/components/art/covers";

export const dynamic = "force-static";

export function GET() {
  const symbols = Object.entries(COVER_ART).map(
    ([motif, art]) =>
      `<symbol id="${motif}" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${art}</symbol>`,
  );
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>`, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
