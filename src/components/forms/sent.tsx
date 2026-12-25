import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { Icon } from "../ui/icon";
import { FORMS } from "./copy";
import type { FormEventName } from "./form-page";
import styles from "./forms.module.css";

export function Sent({ lang, text, event }: { lang: Lang; text: string; event: FormEventName | null }) {
  return (
    <div role="status" className={styles.sent}>
      <Icon name="confirmed" size={48} weight={2} />
      <p>{text}</p>
      <Link href={event?.path ?? `/${lang}`} className={styles.choose}>
        {FORMS[lang].close}
      </Link>
    </div>
  );
}
