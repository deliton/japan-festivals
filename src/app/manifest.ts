import type { MetadataRoute } from "next";
import { VERMILION } from "@/components/brand/colors";
import { APP_ICON_SIDES, ICON_TYPE } from "@/components/brand/sizes";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  const { name, fullName, description } = SITE.ja;
  return {
    name: fullName,
    short_name: name,
    description,
    lang: "ja",
    start_url: "/",
    display: "minimal-ui",
    background_color: "#ffffff",
    theme_color: VERMILION,
    icons: APP_ICON_SIDES.flatMap((side) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: `/app-icon/${side}.png`,
        sizes: `${side}x${side}`,
        type: ICON_TYPE,
        purpose,
      })),
    ),
  };
}
