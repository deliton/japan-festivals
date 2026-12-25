import { CAPTURED, type Screen } from "./phone";
import type { PhotoFile } from "./shots";

const DANJIRI = 272020001;

const danjiri: PhotoFile = { event: DANJIRI, file: "Kishiwada-Danjiri-Matsuri Osaka Japan.jpg" };

export const SCREEN_PHOTOS: Record<Screen, readonly PhotoFile[]> = {
  calendar: [],
  list: [
    danjiri,
    { event: 272020022, file: "岸城神社 岸和田市岸城町 Kishiki-jinja 2013.8.29 - panoramio.jpg" },
    { event: 272020028, file: "Kishiwada Tenjingu haiden.jpg" },
  ],
  map: [],
  event: [
    danjiri,
    { event: DANJIRI, file: "DanjiriWoodCarving.jpg" },
    { event: DANJIRI, file: "Kishiwada Danjiri Festival at night Osaka,JAPAN.jpg" },
    { event: DANJIRI, file: "Kishiwada-Danjiri-Matsuri in the night Osaka Japan.jpg" },
  ],
};

export const filesOn = (screens: readonly Screen[]): PhotoFile[] =>
  screens.filter((screen) => CAPTURED.includes(screen)).flatMap((screen) => SCREEN_PHOTOS[screen]);
