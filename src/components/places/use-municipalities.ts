"use client";

import { useCallback, useState } from "react";
import type { Lang } from "@/lib/dates";
import { loadMunicipalities } from "./municipalities";
import type { Place } from "./store";

type Loading =
  { state: "idle" | "loading" | "failed"; all: readonly Place[] } | { state: "ready"; all: readonly Place[] };

export function useMunicipalities(lang: Lang) {
  const [loading, setLoading] = useState<Loading>({ state: "idle", all: [] });
  const load = useCallback(() => {
    if (loading.state === "loading" || loading.state === "ready") return;
    setLoading({ state: "loading", all: [] });
    loadMunicipalities(lang).then(
      (all) => setLoading({ state: "ready", all }),
      () => setLoading({ state: "failed", all: [] }),
    );
  }, [lang, loading.state]);
  return { ...loading, load };
}
