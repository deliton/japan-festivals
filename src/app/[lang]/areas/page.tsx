import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaRows } from "@/components/areas/area-rows";
import styles from "@/components/areas/areas.module.css";
import { AREAS, localName } from "@/components/areas/copy";
import { Trail } from "@/components/areas/trail";
import { AppNote } from "@/components/home/app-note";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { isLang, type Lang } from "@/lib/dates";
import { coveredPrefectures, findRegion, prefectures } from "../../_data/areas";
import { pageMetadata } from "../../_data/metadata";
import { type Region, REGIONS } from "../../_data/prefectures";

export const revalidate = 3600;

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/areas">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const covered = coveredPrefectures();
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

function moreOf(region: Region, lang: Lang) {
  const name = localName(region, lang);
  return findRegion(region.code) && { more: { href: `/${lang}${region.path}`, label: AREAS[lang].wholeRegion(name) } };
}

export default async function Page({ params }: PageProps<"/[lang]/areas">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const words = AREAS[lang];
  const known = new Map(prefectures().map((prefecture) => [prefecture.code, prefecture]));
  return (
    <div className={ui.page}>
      <Trail lang={lang} trail={[{ label: words.index }]} path="/areas" />
      <h1>{words.index}</h1>
      <p className={styles.lead}>{words.indexLead}</p>
      {REGIONS.map((region) => (
        <Section key={region.code} title={localName(region, lang)} {...moreOf(region, lang)}>
          <AreaRows columns={4} lang={lang} items={region.prefectures.flatMap(({ code }) => known.get(code) ?? [])} />
        </Section>
      ))}
      <AppNote lang={lang} />
    </div>
  );
}
