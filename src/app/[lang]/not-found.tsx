import type { Metadata } from "next";
import { ERRORS } from "@/components/errors/copy";
import { MissingPage } from "@/components/errors/missing-page";
import { isLang } from "@/lib/dates";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const words = ERRORS[isLang(lang) ? lang : "ja"].missing;
  return { title: words.title, description: words.text };
}

export default function NotFound() {
  return <MissingPage />;
}
