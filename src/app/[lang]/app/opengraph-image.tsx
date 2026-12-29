import { notFound } from "next/navigation";
import { APP } from "@/components/app-page/copy";
import { SHARE_SIZE, SHARE_TYPE } from "@/components/share/card";
import { SHARE } from "@/components/share/copy";
import { phonePicture } from "@/components/share/phone-picture";
import { wordsShare } from "@/components/share/site-share";
import { isLang } from "@/lib/dates";

export const revalidate = 86400;

export const size = SHARE_SIZE;

export const contentType = SHARE_TYPE;

export const generateStaticParams = () => [];

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return wordsShare(await phonePicture(lang), { headline: APP[lang].headline, text: SHARE[lang].app }, lang);
}
