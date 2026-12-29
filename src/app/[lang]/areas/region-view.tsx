import type { Metadata } from "next";
import { AreaRows } from "@/components/areas/area-rows";
import styles from "@/components/areas/areas.module.css";
import {
  areaDescription,
  AREAS,
  busiestLine,
  localName,
  pageHeading,
  pageTitle,
  regionText,
} from "@/components/areas/copy";
import { Trail } from "@/components/areas/trail";
import { planYear } from "@/components/areas/year";
import { YearChart } from "@/components/areas/year-chart";
import { EventGrid } from "@/components/event/event-grid";
import { AppNote } from "@/components/home/app-note";
import { SoonLinks } from "@/components/soon/soon-links";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import { type Lang, todayInJapan } from "@/lib/dates";
import { dataYear, eventsIn, nextCards } from "../../_data/area-events";
import type { RegionAreas } from "../../_data/areas";
import { pageMetadata } from "../../_data/metadata";
import { areaShare } from "../../_data/share";

interface Props {
  region: RegionAreas;
  lang: Lang;
}

function load({ code }: RegionAreas) {
  const today = todayInJapan();
  const year = dataYear(today);
  const all = eventsIn(code);
  return { today, year, all, events: all.filter((event) => event.year === year) };
}

export function regionMetadata(region: RegionAreas, lang: Lang): Metadata {
  const { events, year } = load(region);
  const name = localName(region, lang);
  return pageMetadata(lang, region.path, {
    title: pageTitle(pageHeading(name, lang, year, events.length), lang, events.length),
    description: areaDescription(name, events, year, lang),
    picture: areaShare(region, lang),
  });
}

export function RegionView({ region, lang }: Props) {
  const words = AREAS[lang];
  const { today, year, all, events } = load(region);
  const name = localName(region, lang);
  return (
    <div className={ui.page}>
      <Trail lang={lang} trail={[{ label: name }]} path={region.path} />
      <h1>{lang === "ja" ? `${name}の祭り・花火` : `Matsuri and fireworks in ${name}`}</h1>
      <p className={styles.year}>{year}</p>
      <p className={styles.lead}>{regionText(region.prefectures, events.length, lang)}</p>
      <Section title={words.coming}>
        <EventGrid events={nextCards(all, today, "best")} lang={lang} today={today} />
        <SoonLinks lang={lang} path={region.path} />
      </Section>
      <Section title={words.prefectures}>
        <AreaRows columns={2} lang={lang} items={region.prefectures} />
      </Section>
      <Section title={words.busyMonths}>
        <p>{busiestLine(events, lang)}</p>
        <YearChart counts={planYear(events).months.map((month) => month.length)} lang={lang} />
      </Section>
      <AppNote lang={lang} />
    </div>
  );
}
