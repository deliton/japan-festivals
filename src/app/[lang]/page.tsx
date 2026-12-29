import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/ad-slot";
import { daysOf, MonthGrid } from "@/components/calendar/month-grid";
import { AppBand, BAND } from "@/components/home/app-band";
import { AreaList } from "@/components/home/area-list";
import { HOME } from "@/components/home/copy";
import { Hero, HERO_SHOTS } from "@/components/home/hero";
import styles from "@/components/home/home.module.css";
import { Sureness } from "@/components/home/sureness";
import { Upcoming } from "@/components/home/upcoming";
import { YEAR_SHOTS, YearWalk } from "@/components/home/year-walk";
import { PhotoCredits } from "@/components/landing/credits";
import landing from "@/components/landing/landing.module.css";
import { LandingSection } from "@/components/landing/section";
import { SoonLinks } from "@/components/soon/soon-links";
import { JsonLd } from "@/components/ui/json-ld";
import { addDays, isLang, type Lang, todayInJapan } from "@/lib/dates";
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
  const month = nextMonthWithEvents(addDays(today, 7));
  const path = `/${lang}/calendar/${month}`;
  return (
    <LandingSection title={words.calendar(Number(month.slice(5)))} more={{ href: path, label: words.largeCalendar }}>
      <MonthGrid
        lang={lang}
        month={month}
        days={dayCounts(`${month}-01`, daysOf(month).at(-1) ?? month)}
        hrefOf={(day) => `${path}?day=${day}`}
      />
    </LandingSection>
  );
}

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const today = todayInJapan();
  const words = HOME[lang];
  const events = upcoming(today);
  return (
    <div className={landing.landing}>
      <JsonLd data={siteData(lang)} />
      <Hero lang={lang} today={today} />
      <LandingSection title={words.coming} more={{ href: `/${lang}/list`, label: words.all }}>
        {events.length > 0 ? <Upcoming lang={lang} built={today} events={events} /> : <p>{words.empty}</p>}
        <SoonLinks lang={lang} path="" />
        <AdSlot lang={lang} slot="list" shape="banner" />
      </LandingSection>
      <YearWalk lang={lang} today={today} />
      <div className={styles.columns}>
        <Calendar lang={lang} today={today} />
        <LandingSection title={words.areas} more={{ href: `/${lang}/areas`, label: words.allAreas }}>
          <div className={styles.areas}>
            <AreaList areas={coveredPrefectures().slice(0, 7)} lang={lang} />
            <p className={styles.growing}>{words.growing}</p>
          </div>
        </LandingSection>
      </div>
      <Sureness lang={lang} />
      <AppBand lang={lang} today={today} />
      <PhotoCredits
        shots={[...HERO_SHOTS, ...YEAR_SHOTS, BAND.day, BAND.night]}
        screens={["calendar"]}
        lang={lang}
        today={today}
      />
    </div>
  );
}
