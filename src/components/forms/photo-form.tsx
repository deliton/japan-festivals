"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import type { Lang } from "@/lib/dates";
import { FORMS } from "./copy";
import { Check, Field } from "./fields";
import type { FormEventName } from "./form-page";
import styles from "./forms.module.css";
import { PhotoPicker } from "./photo-picker";
import { findProblem } from "./photos";
import { SendArea } from "./send-area";
import { Sent } from "./sent";
import { useSending } from "./use-sending";

export function PhotoForm({ lang, event }: { lang: Lang; event: FormEventName | null }) {
  const { stage, submit } = useSending({ kind: "photo", lang, event: event?.id ?? null });
  const [photos, setPhotos] = useState<readonly File[]>([]);
  const [agreed, setAgreed] = useState(false);
  const words = FORMS[lang];
  if (stage === "sent") return <Sent lang={lang} text={words.sentPhoto} event={event} />;
  const ready = agreed && photos.length > 0 && !findProblem(photos);
  const start = (action: FormEvent<HTMLFormElement>) => {
    action.preventDefault();
    if (ready) void submit(action.currentTarget, photos);
  };
  return (
    <form
      className={styles.form}
      onSubmit={start}
      onChange={({ currentTarget }) => setAgreed(!currentTarget.querySelector("[type=checkbox]:not(:checked)"))}
    >
      <PhotoPicker lang={lang} label={words.photos} photos={photos} onChange={setPhotos} />
      <Field
        name="year"
        label={words.year}
        inputMode="numeric"
        pattern="(19|20)[0-9]{2}"
        maxLength={4}
        title={words.yearHint}
        placeholder={words.yearHint}
      />
      <Field name="credit" label={words.credit} placeholder={words.creditHint} maxLength={80} />
      <Check name="own">{words.own}</Check>
      <Check name="faces">{words.faces}</Check>
      <p className={styles.note}>{words.checked}</p>
      <SendArea lang={lang} stage={stage} label={words.send} disabled={!ready} hint={words.ready} />
      <p className={styles.other}>
        <Link href={`/${lang}/organisers${event ? `?event=${event.id}` : ""}`}>{words.organisersLink}</Link>
      </p>
    </form>
  );
}
