"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/dates";
import { FORMS } from "./copy";
import styles from "./forms.module.css";
import { TippedFloat } from "./tipped-float";
import type { Stage } from "./use-sending";

const nothing = () => () => {};

const useHydrated = () =>
  useSyncExternalStore(
    nothing,
    () => true,
    () => false,
  );

interface Props {
  lang: Lang;
  stage: Stage;
  label: string;
  disabled?: boolean | undefined;
  hint?: string | undefined;
}

export function SendArea({ lang, stage, label, disabled = false, hint }: Props) {
  const words = FORMS[lang];
  const hydrated = useHydrated();
  const failed = stage === "offline" || stage === "unavailable";
  const sending = stage === "sending";
  return (
    <>
      {failed && (
        <>
          <TippedFloat />
          <p role="alert" className={styles.trouble}>
            {words[stage]}
          </p>
        </>
      )}
      <button type="submit" disabled={disabled || sending || !hydrated} className={styles.send}>
        {sending ? words.sending : failed ? words.again : label}
      </button>
      <p role="status" className={styles.spoken}>
        {sending && words.sending}
      </p>
      {disabled && hint && <p className={styles.note}>{hint}</p>}
    </>
  );
}
