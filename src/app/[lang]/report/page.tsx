import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormPage, formMetadata } from "@/components/forms/form-page";
import { Removal } from "@/components/forms/removal";
import { ReportContact } from "@/components/forms/report-contact";
import { ReportForm } from "@/components/forms/report-form";
import { isLang } from "@/lib/dates";
import { formEvent, formPhoto } from "../../_data/form-event";

type Props = PageProps<"/[lang]/report">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? formMetadata(lang, "report", "/report") : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const asked = await searchParams;
  const event = formEvent(asked.event, lang);
  const photo = formPhoto(asked.event, asked.photo, lang);
  const form = <ReportForm lang={lang} event={event} photo={photo?.id ?? null} />;
  const contact = <ReportContact lang={lang} event={event} photo={photo?.id} />;
  const after = <Removal lang={lang} photo={photo?.id} />;
  return <FormPage lang={lang} kind="report" event={event} photo={photo} form={form} contact={contact} after={after} />;
}
