import { ImageResponse } from "next/og";
import { icoOf } from "@/components/brand/ico";
import { square } from "@/components/brand/sizes";
import { Symbol } from "@/components/brand/symbol";

export const dynamic = "force-static";

const SIDES = [16, 32, 48];

export async function GET() {
  const pictures = await Promise.all(
    SIDES.map(async (side) => ({
      side,
      png: Buffer.from(await new ImageResponse(<Symbol size={side} />, square(side)).arrayBuffer()),
    })),
  );
  return new Response(new Uint8Array(icoOf(pictures)), { headers: { "Content-Type": "image/x-icon" } });
}
