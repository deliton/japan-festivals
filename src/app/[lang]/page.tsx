import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/ad-slot";
import { daysOf, MonthGrid } from "@/components/calendar/month-grid";
import { AppNote } from "@/components/home/app-note";
import { AreaList } from "@/components/home/area-list";
import { HOME } from "@/components/home/copy";
import { Hero } from "@/components/home/hero";
import styles from "@/components/home/home.module.css";
import { StateLegend } from "@/components/home/state-legend";
import { Upcoming } from "@/components/home/upcoming";
import { Section } from "@/components/ui/section";
import { JsonLd } from "@/components/ui/json-ld";
import ui from "@/components/ui/ui.module.css";
import { isLang, type Lang, todayInJapan } from "@/lib/dates";
import { alternates, openGraph, SITE } from "@/lib/site";
import { siteData } from "@/lib/structured";
import { coveredPrefectures } from "../_data/areas";
import { dayCounts, nextMonthWithEvents } from "../_data/days";
import { upcoming } from "../_data/upcoming";

export const revalidate = 3600;

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, summary: description } = SITE[lang];
  return {
    title: { absolute: title },
    description,
    alternates: alternates(lang, ""),
    openGraph: openGraph(lang, { title, description }, `/${lang}`),
  };
}

function Calendar({ lang, today }: { lang: Lang; today: string }) {
  const words = HOME[lang];
  const month = nextMonthWithEvents(today);
  const every = daysOf(month);
  const path = `/${lang}/calendar/${month}`;
  return (
    <Section title={words.calendar(Number(month.slice(5)))} more={{ href: path, label: words.wholeCalendar }}>
      <MonthGrid
        lang={lang}
        month={month}
        days={dayCounts(`${month}-01`, every.at(-1) ?? month)}
        hrefOf={(day) => `${path}?day=${day}`}
      />
    </Section>
  );
}

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const today = todayInJapan();
  const words = HOME[lang];
  const events = upcoming(today);
  return (
    <>
      <JsonLd data={siteData(lang)} />
      <Hero lang={lang} />
      <div className={ui.page}>
        <div className={styles.columns}>
          <div>
            <Section title={words.coming} more={{ href: `/${lang}/list`, label: words.all }}>
              {events.length > 0 ? <Upcoming lang={lang} today={today} events={events} /> : <p>{words.empty}</p>}
            </Section>
            <AdSlot lang={lang} slot="list" shape="banner" />
          </div>
          <div>
            <Calendar lang={lang} today={today} />
            <Section title={words.areas} more={{ href: `/${lang}/areas`, label: words.allAreas }}>
              <AreaList areas={coveredPrefectures().slice(0, 7)} lang={lang} />
            </Section>
          </div>
        </div>
        <StateLegend lang={lang} />
        <AppNote lang={lang} />
      </div>
    </>
  );
}
