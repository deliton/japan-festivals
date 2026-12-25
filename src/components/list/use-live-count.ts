"use client";

import { useEffect, useState } from "react";
import type { Lang } from "@/lib/dates";

const PAUSE = 200;

async function loadCount(lang: Lang, query: string, signal: AbortSignal): Promise<number> {
  const answer = await fetch(`/${lang}/list/count?${query}`, { signal });
  if (!answer.ok) throw new Error(`count answered ${answer.status}`);
  return ((await answer.json()) as { total: number }).total;
}

export function useLiveCount(lang: Lang, query: string | null, known: number): number | null {
  const [answer, setAnswer] = useState<{ query: string; total: number | null } | null>(null);
  useEffect(() => {
    if (query === null) return undefined;
    const control = new AbortController();
    const timer = setTimeout(() => {
      loadCount(lang, query, control.signal).then(
        (total) => setAnswer({ query, total }),
        () => control.signal.aborted || setAnswer({ query, total: null }),
      );
    }, PAUSE);
    return () => {
      clearTimeout(timer);
      control.abort();
    };
  }, [lang, query]);
  if (query === null) return known;
  return answer?.query === query ? answer.total : null;
}
