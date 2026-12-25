import { SOURCES } from "@/components/sources/copy";
import { PhotoList } from "@/components/sources/photo-list";
import { PhotoPages } from "@/components/sources/photo-pages";
import { Section } from "@/components/ui/section";
import ui from "@/components/ui/ui.module.css";
import type { Lang } from "@/lib/dates";
import type { PhotoPage } from "../../_data/sources";

export function PhotoSection({ lang, found }: { lang: Lang; found: PhotoPage }) {
  const words = SOURCES[lang];
  const { photos, page, pages } = found;
  return (
    <Section title={words.photos}>
      {photos.length > 0 ? <PhotoList photos={photos} lang={lang} /> : <p>{words.noPhotos}</p>}
      {pages > 1 && <PhotoPages lang={lang} page={page} pages={pages} />}
      <p className={ui.muted}>{words.photosNote}</p>
      <p className={ui.muted}>{words.contact}</p>
    </Section>
  );
}
