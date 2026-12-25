import type { Lang } from "@/lib/dates";
import { Breadcrumb } from "../ui/breadcrumb";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { Marked } from "./marked";
import { PRIVACY } from "./privacy-copy";
import styles from "./prose.module.css";

export function Privacy({ lang }: { lang: Lang }) {
  const words = PRIVACY[lang];
  return (
    <div className={ui.page}>
      <Breadcrumb lang={lang} trail={[{ label: words.title }]} />
      <div className={styles.column}>
        <h1>{words.title}</h1>
        <div className={styles.draft}>
          <strong>{words.draft}</strong>
          <p>{words.draftText}</p>
        </div>
        <section className={styles.part}>
          <h2>{words.short.title}</h2>
          <ul className={styles.part}>
            {words.short.text.map((line) => (
              <li key={line}>
                <Icon name="check" size={20} weight={2.5} />
                {line}
              </li>
            ))}
          </ul>
        </section>
        {words.parts.map(({ title, text }) => (
          <section key={title} className={styles.part}>
            <h2>{title}</h2>
            {text.map((line) => (
              <p key={line}>
                <Marked text={line} />
              </p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
