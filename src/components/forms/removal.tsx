import type { Lang } from "@/lib/dates";
import { FORMS } from "./copy";
import { Contact } from "../ui/contact";
import styles from "./forms.module.css";

export function Removal({ lang, photo }: { lang: Lang; photo?: number | undefined }) {
  const words = FORMS[lang];
  return (
    <section id="removal" className={styles.removal}>
      <h2>{words.removal}</h2>
      <p>{words.removalText}</p>
      {photo !== undefined && <p>{words.photoNumber(photo)}</p>}
      <p>
        <Contact lang={lang} subject={photo === undefined ? photo : words.removalSubject(photo)} />
      </p>
    </section>
  );
}
