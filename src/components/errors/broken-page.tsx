"use client";

import { useParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { ERRORS } from "./copy";
import { Notice } from "./notice";
import { Retry } from "./retry";
import { WaysBack } from "./ways-back";

function watchConnection(changed: () => void): () => void {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
  };
}

export function BrokenPage({ retry }: { error: unknown; retry: () => void }) {
  const lang = useParams<{ lang: string }>().lang === "en" ? "en" : "ja";
  const online = useSyncExternalStore(
    watchConnection,
    () => navigator.onLine,
    () => true,
  );
  const words = ERRORS[lang];
  return (
    <Notice {...(online ? words.broken : words.offline)}>
      <Retry lang={lang} retry={retry} />
      <WaysBack lang={lang} />
    </Notice>
  );
}
