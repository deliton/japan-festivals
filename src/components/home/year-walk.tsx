import Link from "next/link";
import { ahead } from "@/app/_data/landing";
import type { Lang } from "@/lib/dates";
import { eventPath } from "@/lib/site";
import { eventName } from "@/lib/text";
import { StateBadge } from "../event/state-badge";
import { shortWhen } from "../event/when";
import { BigDate, dateParts } from "../landing/big-date";
import { Photo } from "../landing/photo";
import { LandingSection } from "../landing/section";
import { type ShotName, SHOTS } from "../landing/shots";
import { HOME } from "./copy";
import styles from "./year-walk.module.css";

export const YEAR_SHOTS: readonly ShotName[] = ["imamiya", "planting", "hirano", "sumiyoshi", "kishiwada", "sakai"];

export function YearWalk({ lang, today }: { lang: Lang; today: string }) {
  const words = HOME[lang];
  const cards = ahead(YEAR_SHOTS, today);
  if (cards.length === 0) return null;
  return (
    <LandingSection title={words.year} more={{ href: `/${lang}/calendar`, label: words.wholeCalendar }}>
      <ul className={styles.cards}>
        {cards.map(({ name, image, event }) => (
          <li key={name}>
            <Link href={eventPath(event, lang)} prefetch={false} data-night="">
              <Photo image={image} focus={SHOTS[name]} fills="half" />
              <span className={styles.text}>
                <BigDate parts={dateParts(event, lang)} />
                <strong>{eventName(event, lang)}</strong>
                <span>{shortWhen(event, lang, today)}</span>
                <span>
                  {lang === "ja" ? event.city_ja : event.city_en}
                  <StateBadge state={event.state} lang={lang} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
