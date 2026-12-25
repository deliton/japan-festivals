import type { Lang } from "@/lib/dates";

export type FormKind = "photo" | "report" | "organiser";

export interface Submission {
  kind: FormKind;
  lang: Lang;
  event: number | null;
  photo: number | null;
  fields: Record<string, string>;
  photos: readonly File[];
}

export type Outcome = { state: "sent"; receipt: string } | { state: "offline" } | { state: "unavailable" };

type Send = (submission: Submission) => Promise<Outcome>;

export const send: Send = async () => ({ state: navigator.onLine ? "unavailable" : "offline" });
