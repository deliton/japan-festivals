import sharp from "sharp";
import type { Lang } from "@/lib/dates";
import { captureOf } from "../landing/phone";
import { PICTURE_SIZE, type Pictured } from "./card";
import { original } from "./photo";
import { lanterns } from "./picture";

const NIGHT = "#141b2e";
const SCREEN = { width: 330, height: 716 };
const EDGE = 11;
const TOP = 56;
const BODY = { width: SCREEN.width + 2 * EDGE, height: SCREEN.height + 2 * EDGE };
const LEFT = Math.round((PICTURE_SIZE.width - BODY.width) / 2);

const rounded = ({ width, height }: typeof BODY, radius: number, paint: string): Buffer =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius}" ${paint}/></svg>`,
  );

async function drawn(capture: ArrayBuffer): Promise<string> {
  const screen = await sharp(capture)
    .resize(SCREEN)
    .composite([{ input: rounded(SCREEN, 42, 'fill="#fff"'), blend: "dest-in" }])
    .png()
    .toBuffer();
  const whole = await sharp({ create: { ...PICTURE_SIZE, height: TOP + BODY.height, channels: 3, background: NIGHT } })
    .composite([
      { input: rounded(BODY, 54, 'fill="#05070d" stroke="#5b6478" stroke-width="2"'), left: LEFT, top: TOP },
      { input: screen, left: LEFT + EDGE, top: TOP + EDGE },
    ])
    .png()
    .toBuffer();
  const picture = await sharp(whole)
    .extract({ left: 0, top: 0, ...PICTURE_SIZE })
    .jpeg({ quality: 90 })
    .toBuffer();
  return `data:image/jpeg;base64,${picture.toString("base64")}`;
}

export async function phonePicture(lang: Lang): Promise<Pictured> {
  try {
    return { picture: await drawn(await original(captureOf("calendar", lang, "light"))), label: "", credit: "" };
  } catch {
    return lanterns(lang);
  }
}
