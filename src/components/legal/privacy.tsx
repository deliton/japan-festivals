import { type Lang, rangeText } from "@/lib/dates";
import { Breadcrumb, type Crumb } from "../ui/breadcrumb";
import { Contact } from "../ui/contact";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import type { Force } from "./in-force";
import type { Part, PrivacyCopy } from "./privacy-copy";
import styles from "./prose.module.css";

interface Policy {
  lang: Lang;
  words: PrivacyCopy;
  force: Force;
}

function Operator({ lang, words: { operator: words }, force }: Policy) {
  if (!force) return null;
  return (
    <section className={styles.part}>
      <h2>{words.title}</h2>
      <p>
        {words.runBy}
        {force.operator}
      </p>
      <p>
        {words.contact}
        <Contact lang={lang} />
      </p>
      <p>{words.requests}</p>
      <p>{words.changes}</p>
      <p>
        {words.since}
        {rangeText(force.since, force.since, lang)}
      </p>
    </section>
  );
}

function Topic({ title, text, links = [] }: Part) {
  return (
    <section className={styles.part}>
      <h2>{title}</h2>
      {text.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {links.map(({ label, href }) => (
        <a key={href} href={href} rel="noopener" className={styles.link}>
          {label}
        </a>
      ))}
    </section>
  );
}

export function Privacy({ under = [], ...policy }: Policy & { under?: Crumb[] }) {
  const { lang, words, force } = policy;
  return (
    <div className={ui.page}>
      <Breadcrumb lang={lang} trail={[...under, { label: words.title }]} />
      <div className={styles.column}>
        <h1>{words.title}</h1>
        {!force && (
          <div className={styles.draft}>
            <strong>{words.draft}</strong>
            <p>{words.draftText}</p>
          </div>
        )}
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
        {words.parts.map((part) => (
          <Topic key={part.title} {...part} />
        ))}
        <Operator {...policy} />
      </div>
    </div>
  );
}
