import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./landing.module.css";

interface Props {
  title: string;
  more?: { href: string; label: string } | undefined;
  children: ReactNode;
}

export function LandingSection({ title, more, children }: Props) {
  return (
    <section className={`${styles.wrap} ${styles.section}`}>
      <div className={styles.head}>
        <h2>{title}</h2>
        {more && (
          <Link href={more.href} prefetch={false}>
            {more.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
