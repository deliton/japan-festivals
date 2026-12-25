import { SHARE_SIZE, SHARE_TYPE } from "@/components/share/card";
import { siteShare } from "@/components/share/site-share";
import { isLang, LANGS } from "@/lib/dates";
import { SITE } from "@/lib/site";

export const revalidate = 86400;

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const lang = isLang(params.lang) ? params.lang : "ja";
  return [{ id: "home", alt: SITE[lang].title, size: SHARE_SIZE, contentType: SHARE_TYPE }];
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return siteShare(isLang(lang) ? lang : "ja");
}
