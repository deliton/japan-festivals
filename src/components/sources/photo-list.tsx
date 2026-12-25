import Link from "next/link";
import type { Photo } from "@/app/_data/sources";
import type { Lang } from "@/lib/dates";
import { eventName, imageLabel } from "@/lib/text";
import { eventPath } from "@/lib/site";
import { thumb } from "../event/thumb";
import { SOURCES } from "./copy";
import styles from "./sources.module.css";

function EventLinks({ photo, lang }: { photo: Photo; lang: Lang }) {
  return photo.events.map((event) => (
    <b key={event.id}>
      <Link href={eventPath(event, lang)} prefetch={false}>
        {eventName(event, lang)}
      </Link>
    </b>
  ));
}

function Credit({ photo, lang }: { photo: Photo; lang: Lang }) {
  const words = SOURCES[lang];
  const colon = lang === "ja" ? "：" : ": ";
  return (
    <>
      <span>
        {words.author}
        {colon}
        {photo.author}
      </span>
      <span>
        {words.source}
        {colon}
        {photo.credit_line ?? photo.source_name}
      </span>
      <span>
        {words.licence}
        {colon}
        {photo.licence_url ? (
          <a href={photo.licence_url} rel="license noopener">
            {photo.licence}
          </a>
        ) : (
          photo.licence
        )}
        {lang === "ja" ? "・" : " · "}
        {photo.changes ?? (photo.is_cropped === 1 ? words.cropped : words.uncropped)}
      </span>
      {photo.page_url && (
        <a href={photo.page_url} rel="noopener">
          {words.original}
        </a>
      )}
    </>
  );
}

function PhotoItem({ photo, lang }: { photo: Photo; lang: Lang }) {
  const [event] = photo.events;
  const label = event && imageLabel({ ...photo, taken_year: null, caption_ja: null, caption_en: null }, event, lang);
  return (
    <li>
      <img src={thumb(photo.url, 330)} alt="" width={80} height={60} loading="lazy" decoding="async" />
      <div>
        <EventLinks photo={photo} lang={lang} />
        {label && <span>{label}</span>}
        <Credit photo={photo} lang={lang} />
        <span className={styles.muted}>{SOURCES[lang].photoNumber(photo.id)}</span>
        {event && (
          <Link href={`/${lang}/report?event=${event.id}&photo=${photo.id}`} className={styles.report} prefetch={false}>
            {SOURCES[lang].report}
          </Link>
        )}
      </div>
    </li>
  );
}

export function PhotoList({ photos, lang }: { photos: readonly Photo[]; lang: Lang }) {
  return (
    <ul className={styles.photos}>
      {photos.map((photo) => (
        <PhotoItem key={photo.id} photo={photo} lang={lang} />
      ))}
    </ul>
  );
}
