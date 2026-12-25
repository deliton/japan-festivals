import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { Breadcrumb } from "./breadcrumb";
import ui from "./ui.module.css";

export function TitledPage({ lang, title, children }: { lang: Lang; title: string; children: ReactNode }) {
  return (
    <div className={ui.page}>
      <Breadcrumb lang={lang} trail={[{ label: title }]} />
      <h1>{title}</h1>
      {children}
    </div>
  );
}
