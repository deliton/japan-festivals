"use client";

import { useLinkStatus } from "next/link";

export function Pending({ adds = false }: { adds?: boolean }) {
  const { pending } = useLinkStatus();
  return <span hidden data-pending={pending && !adds} data-adding={pending && adds} />;
}
