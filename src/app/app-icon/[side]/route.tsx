import { ImageResponse } from "next/og";
import { AppIcon } from "@/components/brand/app-icon";
import { APP_ICON_SIDES, square } from "@/components/brand/sizes";

export const dynamicParams = false;

export const generateStaticParams = () => APP_ICON_SIDES.map((side) => ({ side: `${side}.png` }));

export async function GET(_: Request, { params }: RouteContext<"/app-icon/[side]">) {
  const side = Number.parseInt((await params).side, 10);
  return new ImageResponse(<AppIcon size={side} />, square(side));
}
