"use client";

import { useParams } from "next/navigation";
import { LIST } from "@/components/list/copy";
import { Message } from "@/components/list/message";
import { TippedDanjiri } from "@/components/list/tipped-danjiri";
import ui from "@/components/ui/ui.module.css";

export default function ListError({ retry }: { retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const words = LIST[lang === "en" ? "en" : "ja"];
  return (
    <div className={ui.page}>
      <h1>{words.title}</h1>
      <Message
        title={words.failed}
        picture={<TippedDanjiri />}
        actions={
          <button type="button" className={ui.primary} onClick={retry}>
            {words.retry}
          </button>
        }
      >
        <p role="alert">{words.failedHint}</p>
      </Message>
    </div>
  );
}
