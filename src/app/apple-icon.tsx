import { ImageResponse } from "next/og";
import { AppIcon } from "@/components/brand/app-icon";
import { ICON_TYPE, square } from "@/components/brand/sizes";

export const size = square(180);

export const contentType = ICON_TYPE;

export default function AppleIcon() {
  return new ImageResponse(<AppIcon size={size.width} />, size);
}
