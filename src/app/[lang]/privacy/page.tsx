import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_FORCE } from "@/components/legal/in-force";
import { privacyMetadata } from "@/components/legal/metadata";
import { Privacy } from "@/components/legal/privacy";
import { PRIVACY } from "@/components/legal/privacy-copy";
import { isLang } from "@/lib/dates";

type Props = PageProps<"/[lang]/privacy">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? privacyMetadata(lang, PRIVACY, SITE_FORCE, "/privacy") : {};
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Privacy lang={lang} words={PRIVACY[lang]} force={SITE_FORCE} />;
}
