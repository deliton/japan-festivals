import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Removal } from "@/components/forms/removal";
import { SOURCES } from "@/components/sources/copy";
import { ReferenceList, SourceList } from "@/components/sources/source-list";
import styles from "@/components/sources/sources.module.css";
import { Section } from "@/components/ui/section";
import { TitledPage } from "@/components/ui/titled-page";
import { isLang } from "@/lib/dates";
import { pageMetadata } from "../../_data/metadata";
import { usedSources } from "../../_data/sources";
import { CreditLists, creditsOn } from "./credit-lists";

export const revalidate = 3600;

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/sources">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? pageMetadata(lang, "/sources", SOURCES[lang]) : {};
}

export default async function Page({ params }: PageProps<"/[lang]/sources">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const words = SOURCES[lang];
  return (
    <TitledPage lang={lang} title={words.title}>
      <p className={styles.text}>{words.credit}</p>
      <Section title={words.festivals}>
        <p className={styles.text}>{words.lead}</p>
        <SourceList sources={usedSources()} lang={lang} />
      </Section>
      <Section title={words.positions}>
        <ReferenceList lang={lang} />
      </Section>
      <CreditLists lang={lang} found={creditsOn(1)} />
      <Removal lang={lang} />
    </TitledPage>
  );
}
