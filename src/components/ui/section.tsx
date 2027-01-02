import Link from "next/link";
import type { ReactNode } from "react";
import ui from "./ui.module.css";

interface Props {
  title: string;
  more?: { href: string; label: string };
  children: ReactNode;
}

export function Section({ title, more, children }: Props) {
  return (
    <section className={ui.section}>
      <div className={ui.sectionHead}>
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
