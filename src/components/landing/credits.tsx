import { credited } from "@/app/_data/landing";
import type { Lang } from "@/lib/dates";
import { eventName } from "@/lib/text";
import { EVENT_PAGE } from "../event-page/copy";
import styles from "./credits.module.css";
import landing from "./landing.module.css";
import type { Screen } from "./phone";
import { filesOn } from "./screen-photos";
import { type ShotName, SHOTS } from "./shots";

interface Props {
  shots: readonly ShotName[];
  screens?: readonly Screen[] | undefined;
  lang: Lang;
  today: string;
}

export function PhotoCredits({ shots, screens = [], lang, today }: Props) {
  const words = EVENT_PAGE[lang];
  const files = [...shots.map((name) => SHOTS[name]), ...filesOn(screens)];
  const photos = [...new Map(credited(files, today).map((photo) => [photo.image.id, photo])).values()];
  if (photos.length === 0) return null;
  return (
    <section className={`${landing.wrap} ${styles.credits}`}>
      <h2>{words.credits}</h2>
      <ul>
        {photos.map(({ image, event }) => (
          <li key={image.id}>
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
