import { type Lang, rangeText } from "@/lib/dates";
import { Breadcrumb } from "../ui/breadcrumb";
import { Contact } from "../ui/contact";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { IN_FORCE } from "./in-force";
import { type Part, PRIVACY } from "./privacy-copy";
import styles from "./prose.module.css";

function Operator({ lang }: { lang: Lang }) {
  const words = PRIVACY[lang].operator;
  if (!IN_FORCE) return null;
  return (
    <section className={styles.part}>
      <h2>{words.title}</h2>
      <p>
        {words.runBy}
        {IN_FORCE.operator}
      </p>
      <p>
        {words.contact}
        <Contact lang={lang} />
      </p>
      <p>{words.address}</p>
      <p>{words.requests}</p>
      <p>{words.changes}</p>
      <p>
        {words.since}
        {rangeText(IN_FORCE.since, IN_FORCE.since, lang)}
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

export function Privacy({ lang }: { lang: Lang }) {
  const words = PRIVACY[lang];
  return (
    <div className={ui.page}>
      <Breadcrumb lang={lang} trail={[{ label: words.title }]} />
      <div className={styles.column}>
        <h1>{words.title}</h1>
        {!IN_FORCE && (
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
        <Operator lang={lang} />
      </div>
    </div>
  );
}
