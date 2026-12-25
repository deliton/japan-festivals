import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormPage, formMetadata } from "@/components/forms/form-page";
import { PhotoForm } from "@/components/forms/photo-form";
import { isLang } from "@/lib/dates";
import { formEvent } from "../../../_data/form-event";

type Props = PageProps<"/[lang]/photos/send">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? formMetadata(lang, "photo", "/photos/send") : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const event = formEvent((await searchParams).event, lang);
  return <FormPage lang={lang} kind="photo" event={event} form={<PhotoForm lang={lang} event={event?.id ?? null} />} />;
}
