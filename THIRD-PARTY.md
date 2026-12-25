# Third-party material

The [PolyForm Strict License](LICENSE) covers the code, the design and the parts of the data that this project wrote itself. It does not cover the material on this page, which belongs to others or is derived from their work. That material keeps the terms of its source, and nothing in LICENSE limits what those terms let anyone do with it.

## Data

| Where | What | Source | Terms |
| --- | --- | --- | --- |
| `data/geo/towns.csv`; in the database, `place.town_ja`, `place.town_en`, and `lat` and `lon` where `position_source` is `geolonia` | Representative points and romanised names of towns in Kobe and Akashi, cut from the national file | [Geolonia 住所データ](https://github.com/geolonia/japanese-addresses), made from 位置参照情報 (国土交通省) and 郵便番号データ (日本郵便) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `data/geo/wikidata.json`; in the database, `place.name_reading`, `place.name_en`, `wikidata_id`, and `lat` and `lon` where `position_source` is `wikidata` | Positions, readings and English names of shrines and venues | [Wikidata](https://www.wikidata.org/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `data/catalog/events.json`, `data/catalog/places.json` and the same rows in `db/yoibi.sqlite` | Names, places, dates and rules of 26 festivals, read from City of Kobe pages and processed | [神戸市ウェブサイト](https://www.city.kobe.lg.jp/), the page linked in each event | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), under the [site's terms](https://www.city.kobe.lg.jp/documents/19135/20170630041802-1.pdf) |

Credit line for the site and the app:

> 位置情報：「位置参照情報」（国土交通省）をもとに Geolonia が作成した住所データ（CC BY 4.0）と Wikidata（CC0）を加工して作成。祭りの情報の一部：神戸市ウェブサイト（神戸市）を加工して作成（CC BY 4.0）。

The other festivals of the study rest on sources that reserve their rights or state no terms, so they are not in this repository.

## Photos

`data/catalog/images.json` and the `image` table hold links and credits. The image files are not in this repository.

| Photo | Author | License |
| --- | --- | --- |
| [Tamonji-sanmon.jpg](https://commons.wikimedia.org/wiki/File:Tamonji-sanmon.jpg) | Bio06940 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [Nagatajinjya0906.JPG](https://commons.wikimedia.org/wiki/File:Nagatajinjya0906.JPG) | Jnn | [CC BY 2.1 jp](https://creativecommons.org/licenses/by/2.1/jp/deed.en) |
| [Kobe Komagabayashi-jinja 01.JPG](https://commons.wikimedia.org/wiki/File:Kobe_Komagabayashi-jinja_01.JPG) | tokisaku | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [Watatsumi-jinja (Tarumi, Kobe), haiden.jpg](https://commons.wikimedia.org/wiki/File:Watatsumi-jinja_%28Tarumi,_Kobe%29,_haiden.jpg) | Saigen Jiro | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |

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

npm downloads these. Their code is not in this repository.
