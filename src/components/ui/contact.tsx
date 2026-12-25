import type { Lang } from "@/lib/dates";
import ui from "./ui.module.css";

const ADDRESS = process.env.NEXT_PUBLIC_CONTACT;
const MISSING: Record<Lang, string> = { ja: "[連絡先は準備中]", en: "[contact address to come]" };

export function Contact({ lang, subject }: { lang: Lang; subject?: string | undefined }) {
  if (!ADDRESS) return <mark className={ui.mark}>{MISSING[lang]}</mark>;
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return <a href={ADDRESS.startsWith("https://") ? ADDRESS : `mailto:${ADDRESS}${query}`}>{ADDRESS}</a>;
}
