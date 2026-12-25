"use client";

import type { Lang } from "@/lib/dates";
import { FORMS } from "./copy";
import { Field } from "./fields";
import type { FormEventName } from "./form-page";
import styles from "./forms.module.css";
import { SendArea } from "./send-area";
import { Sent } from "./sent";
import { useSending } from "./use-sending";

function Reasons({ title, reasons }: { title: string; reasons: readonly (readonly [string, string])[] }) {
  return (
    <fieldset className={styles.reasons}>
      <legend>{title}</legend>
      {reasons.map(([value, label]) => (
        <label key={value}>
          <input type="radio" name="reason" value={value} required />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

export function ReportForm({ lang, event, photo }: { lang: Lang; event: FormEventName | null; photo: number | null }) {
  const { stage, submit } = useSending({ kind: "report", lang, event: event?.id ?? null, photo });
  const words = FORMS[lang];
  if (stage === "sent") return <Sent lang={lang} text={words.sentReport} event={event} />;
  return (
    <form
      className={styles.form}
      onSubmit={(action) => {
        action.preventDefault();
        void submit(action.currentTarget);
      }}
    >
      <Reasons title={words.aboutPhoto} reasons={words.photoReasons} />
      <Reasons title={words.aboutFacts} reasons={words.factReasons} />
      <label className={styles.field}>
        {words.details}
        <textarea name="details" rows={4} maxLength={1000} />
      </label>
      <Field name="proof" type="url" label={words.proof} placeholder={words.proofHint} maxLength={500} />
      <p className={styles.note}>{words.noContact}</p>
      <SendArea lang={lang} stage={stage} label={words.report} />
    </form>
  );
}
