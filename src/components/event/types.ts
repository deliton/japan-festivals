import type { EventSummary, ImageKind } from "@/lib/types";

export interface CardEvent extends EventSummary {
  image_url?: string | null | undefined;
  image_kind?: ImageKind | null | undefined;
  distance_km?: number | undefined;
  near_index?: number | undefined;
}
