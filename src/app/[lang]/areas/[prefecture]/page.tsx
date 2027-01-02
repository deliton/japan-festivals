import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaRows } from "@/components/areas/area-rows";
import styles from "@/components/areas/areas.module.css";
import {
  areaDescription,
  AREAS,
  busiestLine,
  coverageText,
  localName,
  notCoveredText,
  pageHeading,
  pageTitle,
} from "@/components/areas/copy";
import { Trail } from "@/components/areas/trail";
import { planYear } from "@/components/areas/year";
import { YearChart } from "@/components/areas/year-chart";
import { EventGrid } from "@/components/event/event-grid";
import { AppNote } from "@/components/home/app-note";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { SoonLinks } from "@/components/soon/soon-links";
import { isLang, type Lang, todayInJapan } from "@/lib/dates";
import { dataYear, eventsIn, nextCards } from "../../../_data/area-events";
import {
  byEvents,
  findPrefecture,
  findRegion,
  type PrefectureAreas,
  prefectures,
  regionOf,
  regions,
} from "../../../_data/areas";
import { pageMetadata } from "../../../_data/metadata";
import { areaShare } from "../../../_data/share";
import { monthHref } from "../month-href";
import { NotCovered } from "../not-covered";
import { regionMetadata, RegionView } from "../region-view";

export const revalidate = 3600;

export const dynamicParams = false;

export const generateStaticParams = () =>
  [...regions(), ...prefectures()].map(({ path }) => ({ prefecture: path.replace("/areas/", "") }));

function load(prefecture: PrefectureAreas) {
  const today = todayInJapan();
  const year = dataYear(today);
  const areas = byEvents(prefecture.cities);
  const all = eventsIn(prefecture.code);
  return { today, year, areas, all, events: all.filter((event) => event.year === year) };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/areas/[prefecture]">): Promise<Metadata> {
  const { lang, prefecture: slug } = await params;
  const region = findRegion(slug);
  if (isLang(lang) && region) return regionMetadata(region, lang);
  const prefecture = findPrefecture(slug);
  if (!isLang(lang) || !prefecture) return {};
  const { events, year } = load(prefecture);
  const name = localName(prefecture, lang);
  const covered = events.length > 0;
  const metadata = pageMetadata(
    lang,
    `/areas/${slug}`,
    {
      title: pageTitle(pageHeading(name, lang, year, events.length), lang, events.length),
      description: covered ? areaDescription(name, events, year, lang) : notCoveredText(name, lang),
      picture: areaShare(prefecture, lang),
    },
    covered,
  );
  const types = { "text/plain": `/${lang}/areas/${slug}/festivals.txt` };
  return { ...metadata, alternates: { ...metadata.alternates, types } };
}

function Covered({ prefecture, lang }: { prefecture: PrefectureAreas; lang: Lang }) {
  const words = AREAS[lang];
  const { today, year, areas, all, events } = load(prefecture);
  const cards = nextCards(all, today, "best");
  const list = `/${lang}/list?prefecture=${prefecture.code}`;
  const counts = planYear(events).months.map((month) => month.length);
  return (
    <>
      <p className={styles.year}>{year}</p>
      <p className={styles.lead}>
        {coverageText(
          areas.filter((area) => area.events > 0),
          "city",
          events.length,
          lang,
        )}
      </p>
      <Section title={words.cities}>
        <AreaRows columns={2} lang={lang} items={areas} />
      </Section>
      <Section title={words.coming} more={{ href: list, label: words.list }}>
        {cards.length > 0 ? <EventGrid events={cards} lang={lang} today={today} /> : <p>{words.noneAhead}</p>}
        <SoonLinks lang={lang} path={prefecture.path} />
      </Section>
      <Section title={words.busyMonths}>
        <p>{busiestLine(events, lang)}</p>
        <YearChart counts={counts} lang={lang} hrefOf={(month) => monthHref(list, year, month)} />
      </Section>
    </>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/areas/[prefecture]">) {
  const { lang, prefecture: slug } = await params;
  const inside = findRegion(slug);
  if (isLang(lang) && inside) return <RegionView region={inside} lang={lang} />;
  const prefecture = findPrefecture(slug);
  if (!isLang(lang) || !prefecture) notFound();
  const region = regionOf(prefecture.code);
  const above = region ? [{ label: localName(region, lang), href: `/${lang}${region.path}` }] : [];
  const name = localName(prefecture, lang);
  const covered = load(prefecture).events.length > 0;
  return (
    <div className={ui.page}>
      <Trail lang={lang} trail={[...above, { label: name }]} path={`/areas/${slug}`} />
      <h1>{lang === "ja" ? `${name}の祭り・花火` : `Matsuri and fireworks in ${name}`}</h1>
      {covered ? (
        <Covered prefecture={prefecture} lang={lang} />
      ) : (
        <NotCovered lang={lang} name={name} prefecture={prefecture.code} />
      )}
      <AppNote lang={lang} />
    </div>
  );
}
