import type { EventDetail, EventImage, EventSummary } from "@/lib/types";

export interface EventFact {
  key: string;
  value_ja: string | null;
  value_en: string | null;
  source_ja?: string | null | undefined;
  source_en?: string | null | undefined;
}

export interface PageImage extends EventImage {
  changes?: string | null | undefined;
}

interface TextOrigin {
  origin?: string | null | undefined;
  source_name?: string | null | undefined;
  source_url?: string | null | undefined;
  licence_url?: string | null | undefined;
}

export type PageText = EventDetail["texts"][number] & TextOrigin;

export interface PageEvent extends EventSummary {
  reading?: string | null | undefined;
  official_url?: string | null | undefined;
}

export interface PageDetail extends Omit<EventDetail, "event" | "images" | "texts"> {
  event: PageEvent;
  images: PageImage[];
  texts: PageText[];
  facts?: EventFact[] | undefined;
}
