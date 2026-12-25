"use client";

import { useState } from "react";
import type { Lang } from "@/lib/dates";
import { changed, hrefOf, type ListAddress } from "./address";
import { type When, whenOf } from "./when";

export interface Draft {
  address: ListAddress;
  when: When;
}

interface State extends Draft {
  base: string;
}

const EARLIEST = "2000";

const isTyped = (day?: string) => !day || day >= EARLIEST;

export const isReady = ({ from, to }: ListAddress): boolean =>
  isTyped(from) && isTyped(to) && (!from || !to || from <= to);

export function useDraft(lang: Lang, address: ListAddress, today: string) {
  const base = hrefOf(lang, address);
  const fresh = (): State => ({ base, address, when: whenOf(address, today) });
  const [state, setState] = useState<State>(fresh);
  const draft = state.base === base ? state : fresh();
  if (draft !== state) setState(draft);
  const edit = (patch: Partial<ListAddress>, when = draft.when): Draft => {
    const next = { base, address: Object.keys(patch).length > 0 ? changed(draft.address, patch) : draft.address, when };
    setState(next);
    return next;
  };
  return { draft, edit, isChanged: hrefOf(lang, draft.address) !== base };
}
