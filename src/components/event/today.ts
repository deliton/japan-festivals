"use client";

import { useSyncExternalStore } from "react";
import { todayInJapan } from "@/lib/dates";

function onReturn(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

export const useToday = (): string | null =>
  useSyncExternalStore(
    onReturn,
    () => todayInJapan(),
    () => null,
  );

export const useTodaySince = (built: string): string => useToday() ?? built;
