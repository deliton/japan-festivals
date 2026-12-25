import { SOURCES } from "@/components/sources/copy";
import { PhotoList } from "@/components/sources/photo-list";
import { PhotoPages } from "@/components/sources/photo-pages";
import { TextList } from "@/components/sources/text-list";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import type { Lang } from "@/lib/dates";
import { photoCredits, textCredits } from "../../_data/sources";

export function creditsOn(page: number) {
  const { photos, pages } = photoCredits(page);
  const { texts, pages: textPages } = textCredits(page);
  return { page, photos, texts, pages: Math.max(pages, textPages) };
}

export function CreditLists({ lang, found }: { lang: Lang; found: ReturnType<typeof creditsOn> }) {
  const words = SOURCES[lang];
  const { photos, texts, page, pages } = found;
  return (
    <>
      {(photos.length > 0 || page === 1) && (
        <Section title={words.photos}>
          {photos.length > 0 ? <PhotoList photos={photos} lang={lang} /> : <p>{words.noPhotos}</p>}
          <p className={ui.muted}>{words.photosNote}</p>
        </Section>
      )}
      {texts.length > 0 && (
        <Section title={words.texts}>
          <p className={ui.muted}>{words.textsNote}</p>
          <TextList texts={texts} lang={lang} />
        </Section>
      )}
      {pages > 1 && <PhotoPages lang={lang} page={page} pages={pages} />}
    </>
  );
}
