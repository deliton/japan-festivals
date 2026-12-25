import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { alternates } from "@/lib/site";
import { UnlitLantern } from "../app-page/unlit-lantern";
import { PhotoCredit } from "../event/event-card";
import { thumb } from "../event/thumb";
import { Breadcrumb } from "../ui/breadcrumb";
import ui from "../ui/ui.module.css";
import { FORMS } from "./copy";
import styles from "./forms.module.css";
import { FORMS_OPEN } from "./open";
import type { FormKind } from "./send";

export interface FormEventName {
  id: number;
  name: string;
  path: string;
}

export interface FormPhoto {
  id: number;
  url: string;
  name: string;
  credit: string | null;
}

export function formMetadata(lang: Lang, kind: FormKind, path: string): Metadata {
  const { title, description } = FORMS[lang].pages[kind];
  return { title, description, alternates: alternates(lang, path), robots: { index: false, follow: true } };
}

function Closed({ lang, kind, event }: { lang: Lang; kind: FormKind; event: FormEventName | null }) {
  const words = FORMS[lang];
  const { closed, closedText } = words.pages[kind];
  return (
    <div className={styles.closed}>
      <UnlitLantern />
      <h2>{closed}</h2>
      {closedText.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <Link href={event ? event.path : `/${lang}/list`} className={ui.secondary}>
        {event ? words.back : words.backToList}
      </Link>
    </div>
  );
}

interface Props {
  lang: Lang;
  kind: FormKind;
  event: FormEventName | null;
  photo?: FormPhoto | null | undefined;
  form: ReactNode;
  after?: ReactNode | undefined;
}

export function FormPage({ lang, kind, event, photo, form, after }: Props) {
  const { title } = FORMS[lang].pages[kind];
  return (
    <div className={ui.page}>
      <Breadcrumb lang={lang} trail={[{ label: title }]} />
      <div className={styles.column}>
        <h1>{title}</h1>
        {event && <p className={styles.event}>{event.name}</p>}
        {photo && (
          <p className={styles.reported}>
            <img src={thumb(photo.url, 330)} alt="" width={128} height={96} decoding="async" />
            <span>
              {photo.name}
              <PhotoCredit event={{ image_credit: photo.credit }} />
            </span>
          </p>
        )}
        {FORMS_OPEN ? form : <Closed lang={lang} kind={kind} event={event} />}
        {after}
      </div>
    </div>
  );
}
