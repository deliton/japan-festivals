"use client";

import { useState } from "react";
import type { Lang } from "@/lib/dates";
import { FORMS } from "./copy";
import { Field } from "./fields";
import type { FormEventName } from "./form-page";
import styles from "./forms.module.css";
import { PhotoPicker } from "./photo-picker";
import { findProblem } from "./photos";
import { SendArea } from "./send-area";
import { Sent } from "./sent";
import { useSending } from "./use-sending";

export function OrganiserForm({ lang, event, name }: { lang: Lang; event: FormEventName | null; name: string }) {
  const { stage, submit } = useSending({ kind: "organiser", lang, event: event?.id ?? null });
  const [photos, setPhotos] = useState<readonly File[]>([]);
  const words = FORMS[lang];
  if (stage === "sent") return <Sent lang={lang} text={words.sentOrganiser} event={event} />;
  return (
    <form
      className={styles.form}
      onSubmit={(action) => {
        action.preventDefault();
        void submit(action.currentTarget, photos);
      }}
    >
      <p>{words.organisersLead}</p>
      <Field name="festival" label={words.festival} defaultValue={name} maxLength={120} required />
      <Field name="group" label={words.group} autoComplete="organization" maxLength={120} required />
      <Field name="contact" label={words.contact} maxLength={200} required />
      <PhotoPicker lang={lang} label={words.photosOptional} photos={photos} onChange={setPhotos} />
      <Field name="next" label={words.next} placeholder={words.nextHint} maxLength={80} />
      <p className={styles.note}>{words.location}</p>
      <SendArea lang={lang} stage={stage} label={words.send} disabled={findProblem(photos) !== null} />
    </form>
  );
}
