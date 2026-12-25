import type { EventSummary } from "@/lib/types";

export interface CardEvent extends EventSummary {
  distance_km?: number | null | undefined;
  near_index?: number | null | undefined;
}
