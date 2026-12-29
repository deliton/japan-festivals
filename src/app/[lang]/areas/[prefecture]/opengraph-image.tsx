import { notFound } from "next/navigation";
import { SHARE_SIZE, SHARE_TYPE } from "@/components/share/card";
import { SHARE } from "@/components/share/copy";
import { wordsShare } from "@/components/share/site-share";
import { isLang } from "@/lib/dates";
import { findPrefecture, findRegion } from "../../../_data/areas";
import { areaPicture, areaTitle } from "../../../_data/share";

export const revalidate = 86400;

export const size = SHARE_SIZE;

export const contentType = SHARE_TYPE;

export const generateStaticParams = () => [];

export default async function Image({ params }: { params: Promise<{ lang: string; prefecture: string }> }) {
  const { lang, prefecture: slug } = await params;
  const region = findRegion(slug);
  const area = region ?? findPrefecture(slug);
  if (!isLang(lang) || !area) notFound();
  const codes = region ? region.prefectures.map(({ code }) => code) : [area.code];
  const picture = await areaPicture(codes, lang);
  return wordsShare(picture, { headline: areaTitle(area)[lang], text: SHARE[lang].area }, lang);
}
