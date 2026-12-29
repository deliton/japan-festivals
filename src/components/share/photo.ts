import sharp from "sharp";
import type { EventImage } from "@/lib/types";
import { SITE_URL } from "@/lib/site";
import { isCopy } from "../event/thumb";

const MONTH = 2_592_000;
const PATIENCE = 6000;
const MIDDLE = 0.5;

export interface Box {
  width: number;
  height: number;
}

export type Source = Pick<EventImage, "url" | "focus_x" | "focus_y">;

interface Cut extends Box {
  left: number;
  top: number;
}

const between = (value: number, most: number): number => Math.min(Math.max(Math.round(value), 0), most);

export function cutFor(photo: Box, box: Box, focus: Pick<EventImage, "focus_x" | "focus_y">): Cut {
  const scale = Math.min(photo.width / box.width, photo.height / box.height);
  const width = Math.round(box.width * scale);
  const height = Math.round(box.height * scale);
  return {
    left: between((focus.focus_x ?? MIDDLE) * photo.width - width / 2, photo.width - width),
    top: between((focus.focus_y ?? MIDDLE) * photo.height - height / 2, photo.height - height),
    width,
    height,
  };
}

export async function original(url: string): Promise<ArrayBuffer> {
  const answer = await fetch(`${SITE_URL}${url}`, {
    signal: AbortSignal.timeout(PATIENCE),
    next: { revalidate: MONTH },
  });
  if (!answer.ok) throw new Error(`${answer.status} for ${url}`);
  return answer.arrayBuffer();
}

export async function photoPicture(source: Source, box: Box): Promise<string | null> {
  if (!isCopy(source.url)) return null;
  try {
    const photo = sharp(await original(source.url));
    const { width, height } = await photo.metadata();
    const cut = photo.extract(cutFor({ width, height }, box, source)).resize(box.width, box.height);
    return `data:image/jpeg;base64,${(await cut.jpeg({ quality: 88 }).toBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}
