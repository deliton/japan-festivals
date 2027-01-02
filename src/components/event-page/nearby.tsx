import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { EventGrid } from "../event/event-grid";
import type { CardEvent } from "../event/types";
import { Section } from "../ui/section";
import { EVENT_PAGE } from "./copy";
import styles from "./page.module.css";
import type { EventSummary } from "@/lib/types";

interface Props {
  event: EventSummary;
  areaHref: string | undefined;
  others: readonly CardEvent[];
  lang: Lang;
  today: string;
}

export function Nearby({ event, areaHref, others, lang, today }: Props) {
  const words = EVENT_PAGE[lang];
  const href = areaHref ?? `/${lang}/areas`;
  const area = lang === "ja" ? event.city_ja : event.city_en;
  if (others.length === 0) {
    return (
      <p className={styles.onward}>
        <Link href={href} prefetch={false}>
          {words.areaEvents(area)}
        </Link>
      </p>
    );
  }
  return (
    <Section title={words.sameDays} more={{ href, label: words.areaList(area) }}>
      <EventGrid events={others} lang={lang} today={today} />
    </Section>
  );
}
