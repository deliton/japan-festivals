import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { APP_PRIVACY } from "@/components/legal/app-privacy-copy";
import { APP_FORCE } from "@/components/legal/in-force";
import { privacyMetadata } from "@/components/legal/metadata";
import { Privacy } from "@/components/legal/privacy";
import { SHELL } from "@/components/shell/copy";
import { isLang } from "@/lib/dates";

type Props = PageProps<"/[lang]/app/privacy">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? privacyMetadata(lang, APP_PRIVACY, APP_FORCE, "/app/privacy") : {};
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const under = [{ label: SHELL[lang].app, href: `/${lang}/app` }];
  return <Privacy lang={lang} words={APP_PRIVACY[lang]} force={APP_FORCE} under={under} />;
}
