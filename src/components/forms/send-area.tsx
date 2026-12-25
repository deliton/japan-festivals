"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/dates";
import { TippedDanjiri } from "../art/tipped-danjiri";
import { FORMS } from "./copy";
import styles from "./forms.module.css";
import type { Stage } from "./use-sending";

const nothing = () => () => {};

const useHydrated = () =>
  useSyncExternalStore(
    nothing,
    () => true,
    () => false,
  );

function Trouble({ lang, stage }: { lang: Lang; stage: "offline" | "unavailable" }) {
  return (
    <>
      <TippedDanjiri width={200} height={135} className={styles.tipped} />
      <p role="alert" className={styles.trouble}>
        {FORMS[lang][stage]}
      </p>
    </>
  );
}

function actionText(stage: Stage, label: string, lang: Lang): string {
  if (stage === "sending") return FORMS[lang].sending;
  return stage === "offline" || stage === "unavailable" ? FORMS[lang].again : label;
}

interface Props {
  lang: Lang;
  stage: Stage;
  label: string;
  disabled?: boolean | undefined;
  hint?: string | undefined;
}

export function SendArea({ lang, stage, label, disabled = false, hint }: Props) {
  const hydrated = useHydrated();
  const sending = stage === "sending";
  return (
    <>
      {(stage === "offline" || stage === "unavailable") && <Trouble lang={lang} stage={stage} />}
      <button type="submit" disabled={disabled || sending || !hydrated} className={styles.send}>
        {actionText(stage, label, lang)}
      </button>
      <p role="status" className={styles.spoken}>
        {sending && FORMS[lang].sending}
      </p>
      {disabled && hint && <p className={styles.note}>{hint}</p>}
    </>
  );
}
