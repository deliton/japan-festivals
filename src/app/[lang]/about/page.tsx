import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "@/components/about/about.module.css";
import { ABOUT } from "@/components/about/copy";
import { StateBadge } from "@/components/event/state-badge";
import { AreaList, countText } from "@/components/home/area-list";
import { CODE_URL } from "@/components/shell/copy";
import { Contact } from "@/components/ui/contact";
import { Section } from "@/components/ui/section";
import { TitledPage } from "@/components/ui/titled-page";
import { isLang, type Lang, rangeText, todayInJapan } from "@/lib/dates";
import { STATES } from "@/lib/types";
import { dataYear, stateTotals } from "../../_data/area-events";
import { coveredPrefectures } from "../../_data/areas";
import { pageMetadata } from "../../_data/metadata";
import { dataFacts } from "../../_data/sources";

const MAP_LICENCE = "/licences/maplibre-gl.txt";

export const revalidate = 3600;

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? pageMetadata(lang, "/about", ABOUT[lang]) : {};
}

function Paragraphs({ items }: { items: readonly string[] }) {
  return items.map((item) => (
    <p key={item} className={styles.text}>
      {item}
    </p>
  ));
}

function States({ lang }: { lang: Lang }) {
  return (
    <ul className={styles.states}>
      {STATES.map((state) => (
        <li key={state}>
          <span>
            <StateBadge state={state} lang={lang} />
          </span>
          <span>{ABOUT[lang].states[state]}</span>
        </li>
      ))}
    </ul>
  );
}

function Totals({ lang }: { lang: Lang }) {
  const words = ABOUT[lang];
  const year = dataYear(todayInJapan());
  const totals = stateTotals(year);
  const events = Object.values(totals).reduce((sum, count) => sum + count, 0);
  return (
    <Section title={words.totals}>
      <p className={styles.text}>{words.totalsText({ events, confirmed: totals.confirmed ?? 0, year })}</p>
      <ul className={styles.totals}>
        {STATES.filter((state) => totals[state]).map((state) => (
          <li key={state}>
            <StateBadge state={state} lang={lang} />
            <small>{countText(totals[state] ?? 0, lang)}</small>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Coverage({ lang }: { lang: Lang }) {
  const words = ABOUT[lang];
  return (
    <Section title={words.coverage}>
      <p className={styles.text}>{words.coverageText}</p>
      <div className={styles.areas}>
        <AreaList areas={coveredPrefectures()} lang={lang} />
      </div>
      <p>
        <Link href={`/${lang}/areas`} className={styles.link}>
          {words.areas}
        </Link>
      </p>
    </Section>
  );
}

function Limits({ lang }: { lang: Lang }) {
  const words = ABOUT[lang];
  const facts = dataFacts();
  if (!facts?.checked_to) return null;
  const day = (date: string) => rangeText(date, date, lang);
  return (
    <>
      <Section title={words.missing}>
        <Paragraphs items={words.missingText(facts)} />
      </Section>
      <Section title={words.checks}>
        <Paragraphs items={words.checksText(day(facts.checked_from), day(facts.checked_to))} />
        <p>
          <strong>{words.official}</strong>
        </p>
      </Section>
    </>
  );
}

function Mistakes({ lang }: { lang: Lang }) {
  const words = ABOUT[lang];
  return (
    <Section title={words.mistakes}>
      <p className={styles.text}>{words.mistakesText}</p>
      <p>
        <Link href={`/${lang}/report`} className={styles.link}>
          {words.report}
        </Link>
      </p>
      <p className={styles.text}>
        {words.contact}
        <Contact lang={lang} />
      </p>
    </Section>
  );
}

function Licences({ lang }: { lang: Lang }) {
  const words = ABOUT[lang];
  return (
    <Section title={words.code}>
      <p className={styles.text}>
        {words.codeText} <a href={CODE_URL}>{words.codeLink}</a>
      </p>
      <dl className={styles.terms}>
        <div>
          <dt>{words.codeLicence}</dt>
          <dd>
            <a href={`${CODE_URL}/blob/main/LICENSE`} rel="license">
              {words.codeLicenceName}
            </a>
            <br />
            {words.codeTerms}
            <br />
            <a href={MAP_LICENCE} rel="license">
              {words.mapCode}
            </a>
          </dd>
        </div>
        <div>
          <dt>{words.dataLicence}</dt>
          <dd>{words.dataTerms}</dd>
        </div>
        <div>
          <dt>{words.others}</dt>
          <dd>
            {words.othersText} <Link href={`/${lang}/sources`}>{words.sources}</Link>
          </dd>
        </div>
      </dl>
    </Section>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const words = ABOUT[lang];
  return (
    <TitledPage lang={lang} title={words.title}>
      <p className={styles.text}>{words.lead}</p>
      <States lang={lang} />
      <Section title={words.prediction}>
        <Paragraphs items={words.predictionText} />
      </Section>
      <Totals lang={lang} />
      <Coverage lang={lang} />
      <Limits lang={lang} />
      <Mistakes lang={lang} />
      <Licences lang={lang} />
    </TitledPage>
  );
}
