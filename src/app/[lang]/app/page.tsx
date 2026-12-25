import type { Metadata } from "next";
import { notFound } from "next/navigation";
import styles from "@/components/app-page/app-page.module.css";
import { CalendarStop } from "@/components/app-page/calendar-stop";
import { Closing } from "@/components/app-page/closing";
import { APP } from "@/components/app-page/copy";
import { AppHero } from "@/components/app-page/hero";
import { MapStop } from "@/components/app-page/map-stop";
import { NearStop } from "@/components/app-page/near-stop";
import { Rack } from "@/components/app-page/rack";
import { SureStop } from "@/components/app-page/sure-stop";
import { daysOf } from "@/components/calendar/month-grid";
import ui from "@/components/ui/ui.module.css";
import { isLang, todayInJapan } from "@/lib/dates";
import { alternates, openGraph } from "@/lib/site";
import { kobeVenues, liveliestMonth, nearExamples, pickedInKobe, stateExamples } from "../../_data/app-page";
import { dayCounts } from "../../_data/days";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/[lang]/app">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, description } = APP[lang];
  return {
    title,
    description,
    alternates: alternates(lang, "/app"),
    openGraph: openGraph(lang, { title, description }, `/${lang}/app`),
  };
}

export default async function Page({ params }: PageProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const today = todayInJapan();
  const month = liveliestMonth(today);
  const picked = pickedInKobe(today);
  return (
    <>
      <AppHero lang={lang} />
      <div id="tour" className={styles.tour}>
        <div className={ui.page}>
          <p className={styles.plan}>{APP[lang].plan}</p>
          <NearStop lang={lang} today={today} events={nearExamples(today, 4)} />
          <SureStop lang={lang} examples={stateExamples(today)} />
          <CalendarStop lang={lang} month={month} days={dayCounts(`${month}-01`, daysOf(month).at(-1) ?? month)} />
          <MapStop lang={lang} today={today} venues={kobeVenues(picked)} picked={picked} />
        </div>
      </div>
      <Rack lang={lang} />
      <div className={ui.page}>
        <Closing lang={lang} />
      </div>
    </>
  );
}
