import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormPage, formMetadata } from "@/components/forms/form-page";
import { OrganiserForm } from "@/components/forms/organiser-form";
import { Removal } from "@/components/forms/removal";
import { isLang } from "@/lib/dates";
import { formEvent } from "../../_data/form-event";

type Props = PageProps<"/[lang]/organisers">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? formMetadata(lang, "organiser", "/organisers") : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const event = formEvent((await searchParams).event, lang);
  const form = <OrganiserForm lang={lang} event={event?.id ?? null} name={event?.name ?? ""} />;
  return <FormPage lang={lang} kind="organiser" event={event} form={form} after={<Removal lang={lang} />} />;
}
