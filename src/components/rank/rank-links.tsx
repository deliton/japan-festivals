import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { RANK_NAMES, type RankName } from "@/lib/types";
import { RANK } from "./copy";
import { RankChoice } from "./medal";
import styles from "./rank.module.css";

interface Props {
  lang: Lang;
  current: RankName | undefined;
  hrefOf: (name: RankName | undefined) => string;
  pending?: ReactNode;
  className?: string | undefined;
}

export function RankLinks({ lang, current, hrefOf, pending, className = "" }: Props) {
  return (
    <nav aria-label={RANK[lang].shown} className={`${styles.segments} ${className}`}>
      {[undefined, ...RANK_NAMES].map((name) => (
        <Link
          key={name ?? "all"}
          href={hrefOf(name)}
          aria-current={name === current ? "true" : undefined}
          scroll={false}
          prefetch={false}
        >
          <RankChoice name={name} lang={lang} />
          {pending}
        </Link>
      ))}
    </nav>
  );
}
