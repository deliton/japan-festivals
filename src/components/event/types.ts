import type { EventSummary, ImageKind } from "@/lib/types";

export interface CardEvent extends EventSummary {
  image_url?: string | null;
  image_kind?: ImageKind | null;
  distance_km?: number;
  near_index?: number;
}
