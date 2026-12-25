import type { Lang } from "@/lib/dates";
import { Cover } from "../event/cover";
import { PhotoCredit } from "../event/event-card";
import { thumb } from "../event/thumb";
import { Carousel, type Slide } from "./carousel";
import { EVENT_PAGE } from "./copy";
import styles from "./gallery.module.css";
import { needsCover, photoText, sourceSet } from "./photos";
import type { EventDetail, EventSummary, EventImage } from "@/lib/types";

const SIZES = "(min-width: 60rem) 760px, calc(100vw - 2rem)";

function Illustration({ event, lang }: { event: EventSummary; lang: Lang }) {
  return (
    <figure className={styles.slide}>
      <div className={styles.frame}>
        <Cover event={event} />
        <figcaption className={styles.chip}>{EVENT_PAGE[lang].illustration}</figcaption>
      </div>
    </figure>
  );
}

interface PhotoProps {
  image: EventImage;
  text: string;
  isFirst: boolean;
}

function Photo({ image, text, isFirst }: PhotoProps) {
  return (
    <figure className={styles.slide}>
      <div className={image.height > image.width ? `${styles.frame} ${styles.tall}` : styles.frame}>
        <img
          src={image.url}
          srcSet={sourceSet(image)}
          sizes={SIZES}
          width={image.width}
          height={image.height}
          alt={text}
          loading={isFirst ? "eager" : "lazy"}
          fetchPriority={isFirst ? "high" : undefined}
          decoding="async"
        />
      </div>
      <figcaption>
        {text}
        <PhotoCredit event={{ image_credit: image.credit_line }} />
      </figcaption>
    </figure>
  );
}

function slidesOf({ event, images, ...rest }: EventDetail, lang: Lang): Slide[] {
  const words = EVENT_PAGE[lang];
  const withCover = needsCover({ event, images, ...rest });
  const total = images.length + Number(withCover);
  const label = (index: number, text: string) => `${words.photo(index + 1, total)}${words.colon}${text}`;
  const photos = images.map((image, index): Slide => {
    const text = photoText(image, event, lang);
    return {
      id: `photo-${index + 1}`,
      label: label(index, text),
      picture: <Photo image={image} text={text} isFirst={index === 0} />,
      small: <img src={thumb(image.url, 330)} alt="" width={120} height={90} loading="lazy" decoding="async" />,
    };
  });
  if (!withCover) return photos;
  const cover: Slide = {
    id: `photo-${total}`,
    label: label(total - 1, words.illustration),
    picture: <Illustration event={event} lang={lang} />,
    small: <Cover event={event} />,
  };
  return [...photos, cover];
}

export function Gallery({ detail, lang }: { detail: EventDetail; lang: Lang }) {
  const slides = slidesOf(detail, lang);
  const words = EVENT_PAGE[lang];
  const [first] = slides;
  if (slides.length === 1 && first) return <div id={first.id}>{first.picture}</div>;
  return <Carousel slides={slides} label={words.photos} previous={words.previous} next={words.next} />;
}
