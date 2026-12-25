import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Support } from "@/components/legal/support";
import { SUPPORT } from "@/components/legal/support-copy";
import { isLang } from "@/lib/dates";
import { alternates } from "@/lib/site";

type Props = PageProps<"/[lang]/support">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, description } = SUPPORT[lang];
  return { title, description, alternates: alternates(lang, "/support") };
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Support lang={lang} />;
}
