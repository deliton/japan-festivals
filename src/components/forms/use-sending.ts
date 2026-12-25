"use client";

import { useState } from "react";
import { type Outcome, type Submission, send } from "./send";

export type Stage = "editing" | "sending" | Outcome["state"];

function textFields(form: HTMLFormElement): Record<string, string> {
  return Object.fromEntries(
    [...new FormData(form)].flatMap(([name, value]) => (typeof value === "string" ? [[name, value.trim()]] : [])),
  );
}

type About = Pick<Submission, "kind" | "lang" | "event"> & Partial<Pick<Submission, "photo">>;

export function useSending({ photo = null, ...about }: About) {
  const [stage, setStage] = useState<Stage>("editing");
  const submit = async (form: HTMLFormElement, photos: readonly File[] = []) => {
    const submission = { ...about, photo, fields: textFields(form), photos };
    setStage("sending");
    try {
      const { state } = await send(submission);
      setStage(state);
    } catch {
      setStage("offline");
    }
  };
  return { stage, submit };
}
