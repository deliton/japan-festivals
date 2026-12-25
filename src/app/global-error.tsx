"use client";

import { ERRORS } from "@/components/errors/copy";
import { Notice } from "@/components/errors/notice";
import { Retry } from "@/components/errors/retry";
import { LANGS } from "@/lib/dates";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ja">
      <body>
        <title>{`${ERRORS.ja.broken.title}｜よいび`}</title>
        <main id="main">
          <Notice title={ERRORS.ja.broken.title} text={ERRORS.ja.broken.text}>
            <Retry lang="ja" retry={retry} />
            <p lang="en">
              {ERRORS.en.broken.title}. {ERRORS.en.broken.text}
            </p>
            <p>
              {LANGS.map((lang) => (
                <a key={lang} href={`/${lang}`} lang={lang}>
                  {ERRORS[lang].home}
                </a>
              ))}
            </p>
          </Notice>
        </main>
      </body>
    </html>
  );
}
