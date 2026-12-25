import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { imageLabel } from "@/lib/text";
import { thumb } from "../event/thumb";
import { EVENT_PAGE } from "./copy";
import styles from "./credits.module.css";
import { photoName } from "./photos";
import type { EventDetail, EventSummary, EventImage, EventText } from "@/lib/types";

const SHOWN = 5;

interface CreditProps {
  image: EventImage;
  number: number;
  event: EventSummary;
  lang: Lang;
}

function Rights({ image, lang }: { image: EventImage; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const changes = image.changes ?? (image.is_cropped === 1 ? words.cropped : null);
  return (
    <p className={styles.rights}>
      <span>
        {words.licence}
        {image.licence_url ? (
          <a href={image.licence_url} rel="license noopener">
            {image.licence}
          </a>
        ) : (
          image.licence
        )}
      </span>
      {image.page_url && (
        <a href={image.page_url} rel="noopener">
          {words.original}
        </a>
      )}
      {changes && <span>{changes}</span>}
    </p>
  );
}

function Credit({ image, number, event, lang }: CreditProps) {
  const words = EVENT_PAGE[lang];
  const label = imageLabel(image, event, lang);
  return (
    <li>
      <a href={`#photo-${number}`} aria-label={words.showPhoto(number)} className={styles.thumb}>
        <img src={thumb(image.url, 330)} alt="" width={64} height={48} loading="lazy" decoding="async" />
      </a>
      <div>
        <strong>
          {number}. {photoName(image, event, lang)}
        </strong>
        {label && <p>{label}</p>}
        <p>
          {image.credit_line ?? `${words.author}${image.author} · ${words.source}${words.colon}${image.source_name}`}
        </p>
        <Rights image={image} lang={lang} />
        <Link
          href={`/${lang}/report?event=${event.id}&photo=${image.id}`}
          rel="nofollow"
          prefetch={false}
          className={styles.report}
        >
          {words.reportPhoto}
        </Link>
      </div>
    </li>
  );
}

function PhotoCredits({ detail: { event, images }, lang }: { detail: EventDetail; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const items = images.map((image, index) => (
    <Credit key={image.id} image={image} number={index + 1} event={event} lang={lang} />
  ));
  if (items.length === 0) return null;
  return (
    <section className={styles.credits}>
      <h2>{words.credits}</h2>
      <ul>{items.slice(0, SHOWN)}</ul>
      {items.length > SHOWN && (
        <details>
          <summary>{words.allPhotos(items.length)}</summary>
          <ul>{items.slice(SHOWN)}</ul>
        </details>
      )}
    </section>
  );
}

function TextCredits({ texts, lang }: { texts: readonly EventText[]; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const borrowed = texts.filter(
    (text) => text.lang === lang && text.origin !== "own" && text.source_name && text.source_url,
  );
  if (borrowed.length === 0) return null;
  return (
    <section className={styles.credits}>
      <h2>{words.textCredits}</h2>
      <ul>
        {borrowed.map(({ source_name, source_url, licence, licence_url, origin }) => (
          <li key={source_url} className={styles.rights}>
            <a href={source_url ?? undefined} rel="noopener">
              {source_name}
            </a>
            <a href={licence_url ?? undefined} rel="license noopener">
              {licence}
            </a>
            {origin === "adapted" && <span>{words.adapted}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Credits({ detail, lang }: { detail: EventDetail; lang: Lang }) {
  return (
    <div className={styles.column}>
      <TextCredits texts={detail.texts} lang={lang} />
      <PhotoCredits detail={detail} lang={lang} />
    </div>
  );
}
