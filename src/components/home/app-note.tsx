import Link from "next/link";
import type { Lang } from "@/lib/dates";
import ui from "../ui/ui.module.css";
import { HOME } from "./copy";
import styles from "./home.module.css";

export function AppNote({ lang }: { lang: Lang }) {
  const words = HOME[lang];
  return (
    <section className={styles.app}>
      <h2>{words.app}</h2>
      <Link href={`/${lang}/app`} className={ui.secondary} prefetch={false}>
        {words.appMore}
      </Link>
    </section>
  );
}
