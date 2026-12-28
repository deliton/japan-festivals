"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/dates";
import type { RankName } from "@/lib/types";
import { nearParameter, useOrigins } from "../places/store";
import styles from "./calendar.module.css";
import { CALENDAR } from "./copy";
import { Pending } from "./pending";

interface Props {
  lang: Lang;
  path: string;
  tier: RankName | undefined;
  nearHref: string | null;
  inArea: boolean;
}

function useFollowing(near: string, path: string, tail: string) {
  const router = useRouter();
  const followed = useRef<string | null>(null);
  useEffect(() => {
    if (followed.current === null || !near || followed.current === near) return;
    followed.current = near;
    router.push(`${path}?near=${near}${tail}`, { scroll: false });
  }, [near, path, tail, router]);
  return {
    follow: () => {
      followed.current = "";
    },
    stop: () => {
      followed.current = null;
    },
  };
}

export function ScopeSwitch({ lang, path, tier, nearHref, inArea }: Props) {
  const near = nearParameter(useOrigins());
  const tail = tier ? `&tier=${tier}` : "";
  const { follow, stop } = useFollowing(near, path, tail);
  const words = CALENDAR[lang];
  const target = near ? `${path}?near=${near}${tail}` : nearHref;
  return (
    <div role="group" aria-label={words.scope} className={styles.switch}>
      {target ? (
        <Link href={target} scroll={false} prefetch={false} aria-current={nearHref ? "true" : undefined}>
          {words.near}
          <Pending kind="month" />
        </Link>
      ) : (
        <button type="button" popoverTarget="places" onClick={follow}>
          {words.near}
        </button>
      )}
      <Link
        href={tier ? `${path}?tier=${tier}` : path}
        scroll={false}
        prefetch={false}
        aria-current={nearHref || inArea ? undefined : "true"}
        onClick={stop}
      >
        {words.all}
        <Pending kind="month" />
      </Link>
    </div>
  );
}

export function ScopeNote({ lang }: { lang: Lang }) {
  const near = nearParameter(useOrigins());
  const words = CALENDAR[lang];
  return <p className={styles.note}>{near ? words.everywhere : words.noPlaces}</p>;
}
