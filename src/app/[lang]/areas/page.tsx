import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaRows } from "@/components/areas/area-rows";
import styles from "@/components/areas/areas.module.css";
import { AREAS, localName } from "@/components/areas/copy";
import { Trail } from "@/components/areas/trail";
import { AppNote } from "@/components/home/app-note";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { isLang } from "@/lib/dates";
import { prefectureSlug } from "../../_data/area-tree";
import { prefectureCounts } from "../../_data/areas";
import { pageMetadata } from "../../_data/metadata";
import { REGIONS } from "../../_data/prefectures";

export const revalidate = 3600;

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/areas">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const covered = prefectureCounts().filter(({ events }) => events > 0);
  const events = covered.reduce((sum, prefecture) => sum + prefecture.events, 0);
  const words = AREAS[lang];
  return pageMetadata(lang, "/areas", {
    title: words.indexTitle,
    description: words.indexDescription(
      events,
      covered.map((item) => localName(item, lang)),
    ),
  });
}

export default async function Page({ params }: PageProps<"/[lang]/areas">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const words = AREAS[lang];
  const events = new Map(prefectureCounts().map((prefecture) => [prefecture.code, prefecture.events]));
  return (
    <div className={ui.page}>
      <Trail lang={lang} trail={[{ label: words.index }]} path="/areas" />
      <h1>{words.index}</h1>
      <p className={styles.lead}>{words.indexLead}</p>
      {REGIONS.map((region) => (
        <Section key={region.name_en} title={localName(region, lang)}>
          <AreaRows
            columns={4}
            lang={lang}
            items={region.prefectures.map((prefecture) => ({
              ...prefecture,
              events: events.get(prefecture.code) ?? 0,
              path: `/areas/${prefectureSlug(prefecture)}`,
            }))}
          />
        </Section>
      ))}
      <AppNote lang={lang} />
    </div>
  );
}
