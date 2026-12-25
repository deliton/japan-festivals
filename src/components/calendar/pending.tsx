"use client";

import { useLinkStatus } from "next/link";

export function Pending({ kind }: { kind: "month" | "day" }) {
  const { pending } = useLinkStatus();
  return <span hidden data-pending={pending ? kind : undefined} />;
}
