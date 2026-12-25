import type { Lang } from "@/lib/dates";
import { eventName, imageLabel } from "@/lib/text";
import type { EventImage, EventSummary } from "@/lib/types";

const WORDS = {
  ja: { credits: "写真クレジット", cropped: "トリミングあり", original: "元のページ" },
  en: { credits: "Photo credits", cropped: "Cropped", original: "Original page" },
};

export function Images({ event, images, lang }: { event: EventSummary; images: EventImage[]; lang: Lang }) {
  if (images.length === 0) return null;
  return (
    <div className="images">
      {images.map((image) => {
        const label = imageLabel(image, event, lang);
        const caption = lang === "ja" ? image.caption_ja : image.caption_en;
        const shown =
          image.kind === "event"
            ? eventName(event, lang)
            : `${label}: ${lang === "en" && event.place_en ? event.place_en : event.place_ja}`;
        return (
          <figure key={image.id}>
            <img
              src={image.url}
              width={image.width}
              height={image.height}
              alt={caption ?? shown}
              loading="lazy"
              decoding="async"
            />
            {(label || caption) && (
              <figcaption className="muted">{[label, caption].filter(Boolean).join(" / ")}</figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}

export function ImageCredits({ images, lang }: { images: EventImage[]; lang: Lang }) {
  if (images.length === 0) return null;
  const words = WORDS[lang];
  return (
    <section>
      <h2>{words.credits}</h2>
      <ul>
        {images.map((image) => (
          <li key={image.id}>
            {image.credit_line ?? `${image.author} / ${image.source_name}`}
            {" / "}
            {image.licence_url ? (
              <a href={image.licence_url} rel="license noopener">
                {image.licence}
              </a>
            ) : (
              image.licence
            )}
            {image.page_url && (
              <>
                {" / "}
                <a href={image.page_url} rel="noopener">
                  {words.original}
                </a>
              </>
            )}
            {image.is_cropped === 1 && ` / ${words.cropped}`}
          </li>
        ))}
      </ul>
    </section>
  );
}
