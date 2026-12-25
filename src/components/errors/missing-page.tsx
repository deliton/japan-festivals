"use client";

import { useParams } from "next/navigation";
import { MissingNotice } from "./missing-notice";

export function MissingPage() {
  return <MissingNotice lang={useParams<{ lang: string }>().lang === "en" ? "en" : "ja"} />;
}
