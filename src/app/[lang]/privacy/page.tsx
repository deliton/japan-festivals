import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Privacy } from "@/components/legal/privacy";
import { PRIVACY } from "@/components/legal/privacy-copy";
import { isLang } from "@/lib/dates";
import { alternates } from "@/lib/site";

type Props = PageProps<"/[lang]/privacy">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, description } = PRIVACY[lang];
  return { title, description, alternates: alternates(lang, "/privacy"), robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Privacy lang={lang} />;
}
