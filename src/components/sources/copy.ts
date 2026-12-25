import type { Lang } from "@/lib/dates";

interface Reference {
  name: string;
  url: string;
  used: string;
  terms: string;
  terms_url: string;
}

interface Words {
  title: string;
  description: string;
  lead: string;
  festivals: string;
  festivalsUsed: string;
  positions: string;
  credit: string;
  references: Reference[];
  photos: string;
  photosNote: string;
  texts: string;
  textsNote: string;
  adapted: string;
  copied: string;
  languages: Record<Lang, string>;
  photoPages: string;
  pageTitle: (page: number, pages: number) => string;
  previous: string;
  next: string;
  noPhotos: string;
  used: string;
  terms: string;
  noTerms: string;
  reserved: string;
  credited: string;
  checked: string;
  author: string;
  source: string;
  licence: string;
  original: string;
  photoNumber: (id: number) => string;
  cropped: string;
  uncropped: string;
  report: string;
}

const CC_BY = "https://creativecommons.org/licenses/by/4.0/";
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const GEOLONIA = "https://github.com/geolonia/japanese-addresses";
const OPENFREEMAP = "https://openfreemap.org/";
const OSM_COPYRIGHT = "https://www.openstreetmap.org/copyright";
const WIKIDATA = "https://www.wikidata.org/";

export const TERMS: Record<string, { name: string; url: string }> = {
  "CC-BY-4.0": { name: "CC BY 4.0", url: CC_BY },
};

export const SOURCES: Record<Lang, Words> = {
  ja: {
    title: "出典と写真",
    description:
      "よいびが使っている情報と写真の出典の一覧です。利用条件、件数、最終確認日、写真の撮影者とライセンスを載せています。",
    lead: "行事ごとに見たページは、それぞれの行事のページの「出典」にあります。",
    festivals: "祭りの情報",
    festivalsUsed: "祭りの名前、場所、日付",
    positions: "位置、読み方、地図",
    credit:
      "「位置参照情報」（国土交通省）をもとにした Geolonia 住所データ（CC BY 4.0）と Wikidata（CC0）を加工して作成。祭りの情報の一部は神戸市ウェブサイト（神戸市）を加工して作成（CC BY 4.0）。",
    references: [
      {
        name: "Geolonia 住所データ",
        url: GEOLONIA,
        used: "町の代表的な位置とローマ字表記。位置参照情報（国土交通省）と郵便番号データ（日本郵便）をもとに作られたデータです。",
        terms: "CC BY 4.0",
        terms_url: CC_BY,
      },
      {
        name: "Wikidata",
        url: WIKIDATA,
        used: "神社、お寺、会場の位置、読み方、英語名",
        terms: "CC0 1.0",
        terms_url: CC0,
      },
      {
        name: "OpenFreeMap",
        url: OPENFREEMAP,
        used: "地図のページの背景。OpenMapTiles の形式で、OpenStreetMap のデータから作られています。",
        terms: "© OpenMapTiles、© OpenStreetMap contributors",
        terms_url: OSM_COPYRIGHT,
      },
    ],
    photos: "写真の出典",
    photoPages: "写真のページ",
    pageTitle: (page, pages) => `写真の出典（${page}/${pages}ページ）`,
    previous: "前のページ",
    next: "次のページ",
    photosNote:
      "「イラスト」と書かれた絵は、よいびのために描いた図です。行事の写真ではありません。カードなどの小さい写真は、枠に合わせて端が隠れることがあります。",
    texts: "文章の出典",
    textsNote: "祭りの紹介や由来のうち、ほかの方の文章を使ったものです。",
    adapted: "内容を編集しています",
    copied: "原文のまま",
    languages: { ja: "日本語の文章", en: "英語の文章" },
    noPhotos: "写真はまだありません。",
    used: "使った内容",
    terms: "利用条件",
    noTerms: "明記なし",
    reserved: "権利者が権利を保有",
    credited: "表示",
    checked: "最終確認",
    author: "撮影者",
    source: "出典",
    licence: "ライセンス",
    original: "元の写真",
    photoNumber: (id) => `写真番号：${id}`,
    cropped: "トリミングあり",
    uncropped: "トリミングなし",
    report: "この写真を報告",
  },
  en: {
    title: "Sources and photos",
    description:
      "Every source and photo Yoibi uses, with its terms, number of events, last check, photographer and licence.",
    lead: "The exact pages we read for an event are under “Sources” on its own page.",
    festivals: "Festival information",
    festivalsUsed: "festival names, places and dates",
    positions: "Positions, readings and map",
    credit:
      "Positions are based on Geolonia address data (CC BY 4.0), made from the MLIT location reference data, and Wikidata (CC0), processed. Part of the festival data comes from the City of Kobe website (CC BY 4.0), processed.",
    references: [
      {
        name: "Geolonia address data",
        url: GEOLONIA,
        used: "typical positions and romanised names of towns. Made from the location reference data of the Ministry of Land, Infrastructure, Transport and Tourism (MLIT) and the postal codes of Japan Post.",
        terms: "CC BY 4.0",
        terms_url: CC_BY,
      },
      {
        name: "Wikidata",
        url: WIKIDATA,
        used: "positions, readings and English names of shrines, temples and venues",
        terms: "CC0 1.0",
        terms_url: CC0,
      },
      {
        name: "OpenFreeMap",
        url: OPENFREEMAP,
        used: "The background of the map page, in the OpenMapTiles format and made from OpenStreetMap data.",
        terms: "© OpenMapTiles, © OpenStreetMap contributors",
        terms_url: OSM_COPYRIGHT,
      },
    ],
    photos: "Photo credits",
    photoPages: "Pages of photos",
    pageTitle: (page, pages) => `Photo credits, page ${page} of ${pages}`,
    previous: "Previous page",
    next: "Next page",
    photosNote:
      "Pictures labelled “Illustration” were drawn for Yoibi. They are not photos of the event. Small photos, such as those on cards, may have their edges hidden to fit the frame.",
    texts: "Text credits",
    textsNote: "Descriptions and histories of festivals that use the writing of others.",
    adapted: "Edited by us",
    copied: "Unchanged",
    languages: { ja: "Japanese text", en: "English text" },
    noPhotos: "There are no photos yet.",
    used: "Used for",
    terms: "Terms",
    noTerms: "not stated",
    reserved: "rights reserved by the owner",
    credited: "Credit",
    checked: "last checked",
    author: "Photographer",
    source: "Source",
    licence: "Licence",
    original: "Original photo",
    photoNumber: (id) => `Photo number: ${id}`,
    cropped: "Cropped",
    uncropped: "Not cropped",
    report: "Report this photo",
  },
};
