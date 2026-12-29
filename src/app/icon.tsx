import { ImageResponse } from "next/og";
import { Symbol } from "@/components/brand/symbol";
import { ICON_TYPE, square } from "@/components/brand/sizes";

const SIZES = [48, 96, 192];

export const generateImageMetadata = () =>
  SIZES.map((side) => ({ id: String(side), size: square(side), contentType: ICON_TYPE }));

export default async function Icon({ id }: { id: Promise<string> }) {
  const side = Number(await id);
  return new ImageResponse(<Symbol size={side} />, square(side));
}
