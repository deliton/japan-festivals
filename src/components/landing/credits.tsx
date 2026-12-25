import { shown } from "@/app/_data/landing";
import type { Lang } from "@/lib/dates";
import { eventName } from "@/lib/text";
import { EVENT_PAGE } from "../event-page/copy";
import styles from "./credits.module.css";
import landing from "./landing.module.css";
import type { ShotName } from "./shots";

interface Props {
  shots: readonly ShotName[];
  lang: Lang;
  today: string;
}

export function PhotoCredits({ shots, lang, today }: Props) {
  const words = EVENT_PAGE[lang];
  const photos = shown([...new Set(shots)], today);
  if (photos.length === 0) return null;
  return (
    <section className={`${landing.wrap} ${styles.credits}`}>
      <h2>{words.credits}</h2>
      <ul>
        {photos.map(({ name, image, event }) => (
          <li key={name}>
            <strong>{eventName(event, lang)}</strong> {words.author}
            {image.author} ·{" "}
            <a href={image.licence_url ?? undefined} rel="license noopener">
              {image.licence}
            </a>{" "}
            ·{" "}
            <a href={image.page_url ?? undefined} rel="noopener">
              {image.source_name}
            </a>{" "}
            · {words.cropped}
          </li>
        ))}
      </ul>
    </section>
  );
}
