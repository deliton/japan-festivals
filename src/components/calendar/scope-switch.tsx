"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/dates";
import { nearParameter, usePlaces } from "../places/store";
import styles from "./calendar.module.css";
import { CALENDAR } from "./copy";
import { Pending } from "./pending";

interface Props {
  lang: Lang;
  path: string;
  nearHref: string | null;
  inArea: boolean;
}

export function ScopeSwitch({ lang, path, nearHref, inArea }: Props) {
  const near = nearParameter(usePlaces());
  const router = useRouter();
  const followed = useRef<string | null>(null);
  const words = CALENDAR[lang];
  const target = near ? `${path}?near=${near}` : nearHref;
  useEffect(() => {
    if (followed.current === null || !near || followed.current === near) return;
    followed.current = near;
    router.push(`${path}?near=${near}`, { scroll: false });
  }, [near, path, router]);
  return (
    <div role="group" aria-label={words.scope} className={styles.switch}>
      {target ? (
        <Link href={target} scroll={false} prefetch={false} aria-current={nearHref ? "true" : undefined}>
          {words.near}
          <Pending kind="month" />
        </Link>
      ) : (
        <button
          type="button"
          popoverTarget="places"
          onClick={() => {
            followed.current = "";
          }}
        >
          {words.near}
        </button>
      )}
      <Link
        href={path}
        scroll={false}
        prefetch={false}
        aria-current={nearHref || inArea ? undefined : "true"}
        onClick={() => {
          followed.current = null;
        }}
      >
        {words.all}
        <Pending kind="month" />
      </Link>
    </div>
  );
}

export function ScopeNote({ lang }: { lang: Lang }) {
  const near = nearParameter(usePlaces());
  const words = CALENDAR[lang];
  return <p className={styles.note}>{near ? words.everywhere : words.noPlaces}</p>;
}
