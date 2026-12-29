# Third-party material

The [PolyForm Strict License](LICENSE) covers the code, the design and the parts of the data that this project wrote itself. It does not cover the material on this page, which belongs to others or is derived from their work. That material keeps the terms of its source, and nothing in LICENSE limits what those terms let anyone do with it.

## Data

| Where | What | Source | Terms |
| --- | --- | --- | --- |
| `data/geo/towns.csv` and `data/geo/27/towns.csv`; in the database, `place.town_ja`, `place.town_en`, and `lat` and `lon` where `position_source` is `geolonia` | Representative points and romanised names of towns in Kobe, Akashi and Osaka Prefecture, cut from the national file | [Geolonia 住所データ](https://github.com/geolonia/japanese-addresses), made from 位置参照情報 (国土交通省) and 郵便番号データ (日本郵便) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `data/names_en.json`; in the database, `event.name_en` and `wikidata_id` of those festivals | English names of festivals | [Wikidata](https://www.wikidata.org/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `data/geo/wikidata.json` and `data/geo/27/wikidata.json`; in the database, `place.name_reading`, `place.name_en`, `wikidata_id`, and `lat` and `lon` where `position_source` is `wikidata` | Positions, readings and English names of shrines and venues | [Wikidata](https://www.wikidata.org/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Festivals with the source `kobe-city` in `data/catalog/28/`, their copy in `tests/sample/` and the same rows in the database built from them | Names, places, dates and rules, read from City of Kobe pages and processed | [神戸市ウェブサイト](https://www.city.kobe.lg.jp/), the page linked in each event | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), under the [site's terms](https://www.city.kobe.lg.jp/documents/19135/20170630041802-1.pdf) |
| Festivals with the source `osaka-city` in `data/catalog/27/` and the same rows in the database | Names, places, dates and rules, read from City of Osaka pages and processed | [大阪市ホームページ](https://www.city.osaka.lg.jp/), the page linked in each event | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), under the [site's terms](https://www.city.osaka.lg.jp/main/site_policy/0000000124.html) |
| Festivals with the source `wikipedia` in `data/catalog/27/` and the same rows in the database | Names, places and days of shrine and temple rites, taken as facts from articles | [Japanese Wikipedia](https://ja.wikipedia.org/), the article linked in each event | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

Credit line for the site and the app:

> 位置情報：「位置参照情報」（国土交通省）をもとに Geolonia が作成した住所データ（CC BY 4.0）と Wikidata（CC0）を加工して作成。祭りの情報の一部：神戸市ウェブサイト（神戸市）、大阪市ホームページ（大阪市）を加工して作成（CC BY 4.0）、ウィキペディア日本語版（CC BY-SA 4.0）。

The other festivals rest on sources that reserve their rights or state no terms. Of those, this repository holds the name, the date with its rule and the place, with a link to the page.

## Photos

`public/photos/` holds copies of photos and prints from Wikimedia Commons, made smaller and saved as WebP. Each belongs to its author and keeps its own licence, a Creative Commons one or the public domain. The licence of the code does not cover them.

A copy is called `<prefecture>/<id>-<width>.webp`. The row with that `id` in `data/media/images/<prefecture>/` names the author, the licence with its link and the page on Commons, and the website shows the same credit on the page of each festival and in the list of photos.

The photos of [フォトバンクきしわだ](https://www.city.kishiwada.lg.jp/site/photo-bank/) belong to the city of Kishiwada, which allows their use to promote the city, with the credit 写真提供：岸和田市. They may not be sold, passed on or made into photo books, postcards and the like, no person may be cut out of them, and an edit may not spoil what they looked like. This repository holds only their addresses, and the pages load them from the city's website.

## Fonts

Subsets inside the iPhone app, in `ios/Yoibi/Resources/Fonts`, each beside its licence.

| Font | Copyright | License |
| --- | --- | --- |
| [Zen Kaku Gothic New Black](https://github.com/googlefonts/zen-kakugothic) | The Zen Kaku Gothic Project Authors | SIL Open Font License 1.1 |
| [Big Shoulders ExtraBold](https://github.com/xotypeco/big_shoulders) | The Big Shoulders Project Authors | SIL Open Font License 1.1 |

## Packages

| Package | License |
| --- | --- |
| Next.js, React, Vitest | MIT |
| TypeScript | Apache License 2.0 |
| [sharp](https://github.com/lovell/sharp), used on the server to make the share pictures | Apache License 2.0. It downloads a build of [libvips](https://github.com/libvips/libvips), LGPL-3.0-or-later |
| [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js), Copyright (c) 2023, MapLibre contributors | BSD-3-Clause, with the notices of the code it includes |

npm downloads these. Their code is not in this repository. The site sends MapLibre GL JS to the browser on the map page, so it also serves the whole notice at `/licences/maplibre-gl.txt` (`public/licences/maplibre-gl.txt`, a copy of the `LICENSE.txt` in the package).

## Fonts

The build downloads these from Google Fonts and the site serves them. The files are not in this repository.

| Font | Copyright line inside the font file | License |
| --- | --- | --- |
| [Zen Kaku Gothic New](https://fonts.google.com/specimen/Zen+Kaku+Gothic+New) | Copyright 2022 The Zen Project Authors (https://github.com/googlefonts/zen-kakugothic) | [SIL Open Font License 1.1](https://openfontlicense.org) |
| [Big Shoulders](https://fonts.google.com/specimen/Big+Shoulders) | Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders) | [SIL Open Font License 1.1](https://openfontlicense.org) |

## Map

The browser loads the background of the map page straight from OpenFreeMap. Nothing of it is in this repository. The map shows the credit "OpenFreeMap © OpenMapTiles Data from OpenStreetMap".

| What | Source | Terms |
| --- | --- | --- |
| Tiles and the letters on the map | [OpenFreeMap](https://openfreemap.org/) | [MIT](https://github.com/hyperknot/openfreemap/blob/main/LICENSE.md) for the project, the terms below for what the tiles hold |
| Format of the tiles | [OpenMapTiles](https://www.openmaptiles.org/) | [BSD-3-Clause for the code, CC BY 4.0 for the design](https://github.com/openmaptiles/openmaptiles/blob/master/LICENSE.md) |
| Map data | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors | [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
