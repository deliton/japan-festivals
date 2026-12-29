import { SHARE_SIZE, SHARE_TYPE } from "@/components/share/card";
import { siteShare } from "@/components/share/site-share";
import { isLang } from "@/lib/dates";
import { SITE } from "@/lib/site";
import { shotPicture } from "../_data/share";

export const revalidate = 3600;

export const generateStaticParams = () => [];

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const lang = isLang(params.lang) ? params.lang : "ja";
  return [{ id: "home", alt: SITE[lang].title, size: SHARE_SIZE, contentType: SHARE_TYPE }];
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: asked } = await params;
  const lang = isLang(asked) ? asked : "ja";
  return siteShare(await shotPicture("boats", lang), lang);
}
