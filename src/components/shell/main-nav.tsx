"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/dates";
import { nearParameter, useOrigins } from "../places/store";
import { SHELL } from "./copy";
import styles from "./shell.module.css";

const ENTRIES = [
  { key: "list", path: "/list", near: true },
  { key: "map", path: "/map", near: false },
  { key: "calendar", path: "/calendar", near: true },
  { key: "areas", path: "/areas", near: false },
] as const;

export function MainNav({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  const near = nearParameter(useOrigins());
  const words = SHELL[lang];
  return (
    <nav aria-label={words.main} className={styles.nav}>
      {ENTRIES.map((entry) => {
        const path = `/${lang}${entry.path}`;
        const current = pathname === path || pathname.startsWith(`${path}/`);
        return (
          <Link
            key={entry.key}
            href={entry.near && near ? `${path}?near=${near}` : path}
            aria-current={current ? "page" : undefined}
            prefetch={false}
          >
            {words[entry.key]}
          </Link>
        );
      })}
    </nav>
  );
}
