import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Trail } from "@/components/areas/trail";
import { AppNote } from "@/components/home/app-note";
import { Credits } from "@/components/event-page/credits";
import { DateBasis } from "@/components/event-page/date-basis";
import { Gallery } from "@/components/event-page/gallery";
import { pageDescription, pageTitle } from "@/components/event-page/meta";
import { Nearby } from "@/components/event-page/nearby";
import styles from "@/components/event-page/page.module.css";
import { RankNote } from "@/components/event-page/rank-note";
import { Story } from "@/components/event-page/story";
import { Summary } from "@/components/event-page/summary";
import type { EventDetail } from "@/lib/types";
import { JsonLd } from "@/components/ui/json-ld";
import ui from "@/components/ui/ui.module.css";
import { isLang, type Lang, todayInJapan } from "@/lib/dates";
import { daysAhead } from "@/lib/edition";
import { isIndexable } from "@/lib/queries";
import { alternates, eventPath, eventPaths, isCurrentAddress, openGraph } from "@/lib/site";
import { festivalPageData, structuredData } from "@/lib/structured";
import { eventName } from "@/lib/text";
import { areaSteps } from "../../../_data/areas";
import { loadEvent, sameDaysNearby } from "../../../_data/event-page";

export const revalidate = 3600;

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/events/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const detail = isLang(lang) ? loadEvent(slug) : null;
  if (!isLang(lang) || !detail) return {};
  const { event } = detail;
  const today = todayInJapan();
  const ahead = daysAhead(detail, today);
  const title = pageTitle(event, lang, ahead);
  const description = pageDescription(detail, lang, today, ahead);
  return {
    title,
    description,
    alternates: alternates(lang, eventPaths(event)),
    openGraph: openGraph(lang, { title, description }, eventPath(event, lang), "article"),
    robots: isIndexable(detail) ? undefined : { index: false, follow: true },
  };
}

function StructuredData({ detail, lang }: { detail: EventDetail; lang: Lang }) {
  const today = todayInJapan();
  const description = pageDescription(detail, lang, today, daysAhead(detail, today));
  return <JsonLd data={[festivalPageData(detail, lang, description), ...structuredData(detail, lang, description)]} />;
}

export default async function Page({ params }: PageProps<"/[lang]/events/[slug]">) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const detail = loadEvent(slug);
  if (!detail) notFound();
  const { event } = detail;
  if (!isCurrentAddress(event, slug, lang)) permanentRedirect(eventPath(event, lang));
  const today = todayInJapan();
  const areas = areaSteps(event).map((step) => ({
    label: lang === "ja" ? step.name_ja : step.name_en,
    href: `/${lang}${step.path}`,
  }));
  return (
    <div className={ui.page}>
      <StructuredData detail={detail} lang={lang} />
      <Trail lang={lang} trail={[...areas, { label: eventName(event, lang) }]} path={eventPath(event, lang).slice(3)} />
      <article className={styles.columns}>
        <Gallery detail={detail} lang={lang} />
        <div className={styles.side}>
          <Summary detail={detail} lang={lang} today={today} />
        </div>
        <Story detail={detail} lang={lang} today={today} />
      </article>
      <Nearby
        event={event}
        areaHref={areas.at(-1)?.href}
        others={sameDaysNearby(event, today)}
        lang={lang}
        today={today}
      />
      <AppNote lang={lang} />
      <Credits detail={detail} lang={lang} />
      {event.state !== "cancelled" && <DateBasis detail={detail} lang={lang} />}
      {event.tier !== 0 && <RankNote tier={event.tier} reasons={detail.tier_reasons} lang={lang} />}
    </div>
  );
}
