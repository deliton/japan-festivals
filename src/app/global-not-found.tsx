import type { Metadata, Viewport } from "next";
import { ERRORS } from "@/components/errors/copy";
import styles from "@/components/errors/errors.module.css";
import { MissingNotice } from "@/components/errors/missing-notice";
import { PlainHeader } from "@/components/errors/plain-header";
import { LANGS } from "@/lib/dates";
import { heading, poster } from "./fonts";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export const metadata: Metadata = {
  title: `${ERRORS.ja.missing.title} / ${ERRORS.en.missing.title}｜よいび`,
  description: `${ERRORS.ja.missing.text} ${ERRORS.en.missing.text}`,
};

const CHOOSE_LANGUAGE = 'if(/^\\/en(\\/|$)/.test(location.pathname))document.documentElement.lang="en"';

export default function GlobalNotFound() {
  return (
    <html lang="ja" className={`${heading.variable} ${poster.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: CHOOSE_LANGUAGE }} />
        {LANGS.map((lang) => (
          <div key={lang} lang={lang} className={styles[lang]}>
            <PlainHeader lang={lang} />
            <main>
              <MissingNotice lang={lang} />
            </main>
          </div>
        ))}
      </body>
    </html>
  );
}
