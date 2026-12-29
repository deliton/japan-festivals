"use client";

import { useEffect } from "react";
import { countVisits } from "@/lib/visits";

export function Visits() {
  useEffect(countVisits, []);
  return null;
}
