import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SOURCES } from "@/components/sources/copy";
import { PhotoList } from "@/components/sources/photo-list";
import { ReferenceList, SourceList } from "@/components/sources/source-list";
import styles from "@/components/sources/sources.module.css";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { isLang } from "@/lib/dates";
import { pageMetadata } from "../../_data/metadata";
import { photoCredits, usedSources } from "../../_data/sources";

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
  const photos = photoCredits();
  return (
    <div className={ui.page}>
      <Breadcrumb lang={lang} trail={[{ label: words.title }]} />
      <h1>{words.title}</h1>
      <p className={styles.text}>{words.credit}</p>
      <Section title={words.festivals}>
        <p className={styles.text}>{words.lead}</p>
        <SourceList sources={usedSources()} lang={lang} />
      </Section>
      <Section title={words.positions}>
        <ReferenceList lang={lang} />
      </Section>
      <Section title={words.photos}>
        {photos.length > 0 ? <PhotoList photos={photos} lang={lang} /> : <p>{words.noPhotos}</p>}
        <p className={ui.muted}>{words.photosNote}</p>
        <p className={ui.muted}>{words.contact}</p>
      </Section>
    </div>
  );
}
