import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { Mascot } from "../brand/mascot";
import { Breadcrumb } from "../ui/breadcrumb";
import ui from "../ui/ui.module.css";
import { Marked } from "./marked";
import styles from "./prose.module.css";
import { type Question, SUPPORT } from "./support-copy";

function Contact({ lang }: { lang: Lang }) {
  const words = SUPPORT[lang];
  return (
    <section className={styles.contact}>
      <Mascot size={88} />
      <h2>{words.contact}</h2>
      <p>{words.contactText}</p>
      <p>
        <Marked text={words.contactAddress} />
      </p>
      <div className={styles.links}>
        <Link href={`/${lang}/report`} prefetch={false}>
          {words.report}
        </Link>
        <Link href={`/${lang}/organisers`} prefetch={false}>
          {words.organisers}
        </Link>
      </div>
    </section>
  );
}

function Answer({ item, lang }: { item: Question; lang: Lang }) {
  return (
    <article id={item.id} className={styles.question}>
      <h3>{item.question}</h3>
      {item.answer.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {item.link && (
        <Link href={`/${lang}${item.link.path}`} className={styles.link} prefetch={false}>
          {item.link.label}
        </Link>
      )}
    </article>
  );
}

export function Support({ lang }: { lang: Lang }) {
  const words = SUPPORT[lang];
  return (
    <div className={ui.page}>
      <Breadcrumb lang={lang} trail={[{ label: words.title }]} />
      <div className={styles.column}>
        <div>
          <h1>{words.title}</h1>
          <p className={styles.lead}>{words.lead}</p>
        </div>
        <Contact lang={lang} />
        {words.topics.map(({ title, questions }) => (
          <section key={title} className={styles.part}>
            <h2>{title}</h2>
            {questions.map((item) => (
              <Answer key={item.id} item={item} lang={lang} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
