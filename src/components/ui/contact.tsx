import type { Lang } from "@/lib/dates";
import ui from "./ui.module.css";

const ADDRESS = process.env.NEXT_PUBLIC_CONTACT;
const MISSING: Record<Lang, string> = { ja: "[連絡先は準備中]", en: "[contact address to come]" };

interface Props {
  lang: Lang;
  subject?: string | undefined;
  body?: string | undefined;
}

function mailQuery(fields: Record<string, string | undefined>): string {
  const given = Object.entries(fields).filter(([, value]) => value);
  const query = given.map(([name, value]) => `${name}=${encodeURIComponent(value ?? "")}`).join("&");
  return query && `?${query}`;
}

export function Contact({ lang, subject, body }: Props) {
  if (!ADDRESS) return <mark className={ui.mark}>{MISSING[lang]}</mark>;
  return (
    <a href={ADDRESS.startsWith("https://") ? ADDRESS : `mailto:${ADDRESS}${mailQuery({ subject, body })}`}>
      {ADDRESS}
    </a>
  );
}
