"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { nearParameter, useOrigins } from "../places/store";
import { changed, hrefOf, type ListAddress } from "./address";
import { Pending } from "./pending";

interface Props {
  lang: Lang;
  address: ListAddress;
  patch: Partial<ListAddress>;
  current?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
}

export function NearLink({ lang, address, patch, current, className, children }: Props) {
  const saved = nearParameter(useOrigins());
  const near = address.near.length > 0 ? address.near : saved.split(";").filter(Boolean);
  if (near.length === 0) {
    return (
      <button type="button" popoverTarget="places" className={className}>
        {children}
      </button>
    );
  }
  return (
    <Link
      href={hrefOf(lang, changed(address, { near, ...patch }))}
      className={className}
      aria-current={current ? "true" : undefined}
      scroll={false}
      prefetch={false}
    >
      {children}
      <Pending />
    </Link>
  );
}
