import type { Lang } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";
import { Contact } from "../ui/contact";
import type { FormEventName } from "./form-page";

interface Words {
  subject: string;
  about: (name: string) => string;
  festival: string;
  page: string;
  photo: string;
  questions: readonly string[];
}

const WORDS: Record<Lang, Words> = {
  ja: {
    subject: "よいびの間違いのお知らせ",
    about: (name) => `よいび：${name}について`,
    festival: "祭り：",
    page: "ページ：",
    photo: "写真番号：",
    questions: ["違っているところ：", "正しい内容：", "確かめられるページ（あれば）："],
  },
  en: {
    subject: "A mistake on Yoibi",
    about: (name) => `Yoibi: about ${name}`,
    festival: "Festival: ",
    page: "Page: ",
    photo: "Photo number: ",
    questions: ["What is wrong: ", "What it should be: ", "A page that shows it (if you have one): "],
  },
};

interface Props {
  lang: Lang;
  event: FormEventName | null;
  photo?: number | undefined;
}

export function ReportContact({ lang, event, photo }: Props) {
  const words = WORDS[lang];
  const known = [
    `${words.festival}${event?.name ?? ""}`,
    `${words.page}${event ? `${SITE_URL}${event.path}` : ""}`,
    ...(photo === undefined ? [] : [`${words.photo}${photo}`]),
  ];
  const body = [...known, "", ...words.questions].join("\r\n");
  return <Contact lang={lang} subject={event ? words.about(event.name) : words.subject} body={body} />;
}
