import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/dates";
import { findArea } from "../../../../_data/areas";
import { AreaView, areaMetadata } from "../../area-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/areas/[prefecture]/[city]">): Promise<Metadata> {
  const { lang, ...slugs } = await params;
  const found = findArea(slugs);
  return found && isLang(lang) ? areaMetadata(found, lang) : {};
}

export default async function Page({ params }: PageProps<"/[lang]/areas/[prefecture]/[city]">) {
  const { lang, ...slugs } = await params;
  const found = findArea(slugs);
  if (!found || !isLang(lang)) notFound();
  return <AreaView found={found} lang={lang} />;
}
