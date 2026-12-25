import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SOURCES } from "@/components/sources/copy";
import { TitledPage } from "@/components/ui/titled-page";
import { isLang } from "@/lib/dates";
import { pageMetadata } from "../../../_data/metadata";
import { photoCredits } from "../../../_data/sources";
import { PhotoSection } from "../photo-section";

export const revalidate = 3600;

export const generateStaticParams = () => [];

async function open(params: PageProps<"/[lang]/sources/[page]">["params"]) {
  const { lang, page } = await params;
  const found = /^[1-9]\d{0,4}$/.test(page) && page !== "1" ? photoCredits(Number(page)) : null;
  if (!isLang(lang) || !found || found.page > found.pages) return null;
  return { lang, found, title: SOURCES[lang].pageTitle(found.page, found.pages) };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/sources/[page]">): Promise<Metadata> {
  const asked = await open(params);
  if (!asked) return {};
  const { lang, found, title } = asked;
  return pageMetadata(lang, `/sources/${found.page}`, { title, description: SOURCES[lang].description });
}

export default async function Page({ params }: PageProps<"/[lang]/sources/[page]">) {
  const asked = await open(params);
  if (!asked) notFound();
  const { lang, found, title } = asked;
  return (
    <TitledPage lang={lang} title={title}>
      <PhotoSection lang={lang} found={found} />
    </TitledPage>
  );
}
