import type { EventDetail, EventImage, EventSummary } from "@/lib/types";

export interface EventFact {
  key: string;
  value_ja: string | null;
  value_en: string | null;
  source_ja?: string | null;
  source_en?: string | null;
}

export interface PageImage extends EventImage {
  changes?: string | null;
}

interface TextOrigin {
  origin?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  licence_url?: string | null;
}

export type PageText = EventDetail["texts"][number] & TextOrigin;

export interface PageEvent extends EventSummary {
  reading?: string | null;
  official_url?: string | null;
}

export interface PageDetail extends Omit<EventDetail, "event" | "images" | "texts"> {
  event: PageEvent;
  images: PageImage[];
  texts: PageText[];
  facts?: EventFact[];
}
