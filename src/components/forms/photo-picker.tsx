"use client";

import { type ChangeEvent, useEffect, useId, useRef, useState } from "react";
import type { Lang } from "@/lib/dates";
import { Icon } from "../ui/icon";
import { FORMS } from "./copy";
import styles from "./forms.module.css";
import { ACCEPTED, addPhotos, findProblem, type PhotoProblem, photoKey } from "./photos";

function Preview({ file, label }: { file: File; label: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const address = URL.createObjectURL(file);
    if (image.current) image.current.src = address;
    return () => URL.revokeObjectURL(address);
  }, [file]);
  if (failed) return <span className={styles.preview}>{label}</span>;
  return (
    <img ref={image} alt={label} width={96} height={96} className={styles.preview} onError={() => setFailed(true)} />
  );
}

function problemText(problem: PhotoProblem, lang: Lang): string {
  const words = FORMS[lang];
  return problem.kind === "many" ? words.many : words[problem.kind](problem.number);
}

interface ChosenProps {
  lang: Lang;
  photos: readonly File[];
  wrong: number;
  remove: (file: File) => void;
}

function Chosen({ lang, photos, wrong, remove }: ChosenProps) {
  const words = FORMS[lang];
  if (photos.length === 0) return null;
  return (
    <ul>
      {photos.map((file, index) => (
        <li key={photoKey(file)} className={index === wrong ? styles.wrong : undefined}>
          <Preview file={file} label={words.photo(index + 1)} />
          <button type="button" aria-label={words.remove(index + 1)} onClick={() => remove(file)}>
            <Icon name="close" size={16} weight={2.5} />
          </button>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  lang: Lang;
  label: string;
  photos: readonly File[];
  onChange: (photos: File[]) => void;
}

export function PhotoPicker({ lang, label, photos, onChange }: Props) {
  const [dropped, setDropped] = useState(false);
  const title = useId();
  const problem: PhotoProblem | null = findProblem(photos) ?? (dropped ? { kind: "many" } : null);
  const wrong = problem && problem.kind !== "many" ? problem.number - 1 : -1;
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const result = addPhotos(photos, [...(event.target.files ?? [])]);
    event.target.value = "";
    setDropped(result.dropped);
    onChange(result.photos);
  };
  const remove = (file: File) => {
    setDropped(false);
    onChange(photos.filter((photo) => photo !== file));
  };
  return (
    <div role="group" aria-labelledby={title} className={styles.photos}>
      <span id={title}>{label}</span>
      <Chosen lang={lang} photos={photos} wrong={wrong} remove={remove} />
      <label className={styles.choose}>
        <input type="file" accept={ACCEPTED} multiple onChange={pick} />
        {FORMS[lang].choose}
      </label>
      {problem && (
        <p role="alert" className={styles.trouble}>
          {problemText(problem, lang)}
        </p>
      )}
    </div>
  );
}
