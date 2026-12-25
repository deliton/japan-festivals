"use client";

import { useState } from "react";
import type { Lang } from "@/lib/dates";
import { PLACES } from "../places/copy";
import { locate } from "../places/locate";
import { savePlace } from "../places/store";
import { Icon } from "../ui/icon";
import { HOME } from "./copy";
import styles from "./hero.module.css";

type Progress = "idle" | "busy" | "denied";

export function NearMe({ lang }: { lang: Lang }) {
  const [progress, setProgress] = useState<Progress>("idle");
  const words = HOME[lang];
  const start = async () => {
    setProgress("busy");
    try {
      savePlace(0, { name: PLACES[lang].here, ...(await locate()) });
      setProgress("idle");
    } catch {
      setProgress("denied");
    }
  };
  return (
    <>
      <button type="button" onClick={() => void start()} disabled={progress === "busy"} className={styles.here}>
        <Icon name="locate" size={20} />
        {progress === "busy" ? words.locating : words.here}
      </button>
      <p role="status" className={styles.message}>
        {progress === "denied" && words.denied}
      </p>
    </>
  );
}
