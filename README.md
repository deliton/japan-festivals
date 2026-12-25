# 日本の祭り・花火 · Japan Festivals

A website and a data service about festivals and fireworks in Japan, in Japanese and English. It says what is on near a place and when, and it says how sure the date is. An iPhone app will ship with the same database inside and fetch only what changed. "Yoibi" (よいび) is the working name.

> Status: first version of the data pipeline, the database, the API and plain pages. There is no visual design yet, no iPhone app, and nothing is deployed.

## Two editions of the data

| Edition | Where | Festivals | What it holds |
| --- | --- | --- | --- |
| open | this repository | 26 | Kobe festivals known only from pages the city publishes under CC BY 4.0 |
| full | `private/`, not in this repository | 436 | All of the Akashi and Kobe study, including rows from sources without an open licence |

Everything here runs on the open edition. When `private/` exists, the data scripts and tests use it too.

## Getting started

Node 22.13 or later and Python 3.11 or later. The Python scripts need no packages.

```sh
git clone https://github.com/deliton/japan-festivals.git
cd japan-festivals
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests for queries, search, texts and updates |
| `npm run test:http` | Builds the site, starts it and tests pages and API over HTTP |
| `npm run test:data` | Python tests for rules, catalogue and database build |
| `npm run typecheck` | Type check |
| `npm run data:release -- 2027010101` | Builds the database and publishes the file and the delta from the previous version |
| `npm run data:open` | Cuts the open edition from the full one |

## Layout

```
data/            Shared reference data and the open catalogue
db/              The database the site reads
public/data/     What the app downloads: manifest, whole file, deltas
scripts/data/    Rules, geocoding, database build, deltas, releases
src/app/         Pages and API routes
src/lib/         Queries, search, texts, update planning, delta reference code
tests/           Unit and HTTP tests
bench/           Measurements
```

## Settings

All are optional. See `.env.example`.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Address used in canonical links and sitemaps |
| `YOIBI_DATABASE` | Database to read instead of `db/yoibi.sqlite` |
| `YOIBI_FILES` | Folder with the manifest instead of `public/data` |
| `YOIBI_FILES_URL` | Where the app downloads files from instead of `/data/` |
| `NEXT_PUBLIC_AD_CLIENT`, `NEXT_PUBLIC_AD_UNIT_LIST`, `NEXT_PUBLIC_AD_UNIT_EVENT` | Ad ids. Without them no ad code is sent |

## API

All answers are JSON. A wrong parameter answers 400 with a reason.

| Route | Parameters |
| --- | --- |
| `/api/v1/events` | `from`, `to`, `type`, `state`, `city`, `q`, `undated`, `limit`, `offset` |
| `/api/v1/near` | `lat`, `lon`, `radius_km`, `sort` (`best`, `distance`, `date`), and the filters above |
| `/api/v1/map` | `bbox` (west, south, east, north), `zoom`, and the filters above. Clusters when far, single events when near |
| `/api/v1/events/{id}` | One event with rule, years, past dates, sources, texts, images and Platinum criteria |
| `/api/v1/updates` | `version` and `schema` that the app holds |

## Date states

`confirmed` means the organiser published it. `expected` means a rule or past years give it. `uncertain` means only a registry has it, or past years disagree. `month_only` never shows a day. `cancelled` stays visible. The site always prints the state, and only `confirmed` and `cancelled` dates are given to search engines as event data. Pages that rest only on a registry are kept out of search engines.

## Images

| `kind` | Shown as |
| --- | --- |
| `event` | Photo of the festival, no label |
| `organiser` | 主催者提供 / From the organiser |
| `visitor` | みんなの写真 / Visitor photo |
| `place` | 神社の写真, お寺の写真 or 会場の写真 / Photo of the shrine, temple or place |
| `illustration` | イラスト / Illustration, chosen by `event.motif` when the page has only a photo of the place or none |

Each image carries author, source, licence, link to the original page and `clearance`, the reason it may be used: `licence`, `site_terms`, `permission`, `sender` or `own_work`. An image without a clearance stays in the catalogue with a note and never enters the database, so neither the site nor the app can show it. Credits are the last block of the page. `credit_line` holds wording that a source asks for, such as 写真提供：神戸市.

There are no illustrations yet, and no way to send a photo. No image file is in this repository: the pages load them from Wikimedia Commons. Before launch they should be copied to our own storage.

## Updates for the app

1. The app ships with the database and copies it to a writable folder.
2. It asks `/api/v1/updates` with its version. The answer is `none`, a chain of deltas, or the whole file. The whole file comes when the schema changed, when the app missed more than 24 versions, or when the deltas would weigh more than 30% of it.
3. It checks the SHA-256 of what it downloaded, applies a delta in one transaction, and compares a hash of the resulting content with the one the server published. Any mismatch rolls back.
4. Without a connection it keeps what it has.

`src/lib/delta.ts` is the reference for the Swift version. The content hash is over rows, not over the file, so two SQLite versions agree on it. Things the user saves belong in another file.

## Search

SQLite's own tokenizers do not split Japanese, and iOS does not let an app count on extensions. Text is folded (NFKC, lower case, katakana to hiragana, accents removed) and Japanese runs are cut into overlapping pairs of characters before they go into FTS5. A query is cut the same way. `data/search-cases.json` holds cases that every implementation must match. The database searches names and places. `--body-search` in `synthetic.py` measures searching the long texts as well.

## Measurements

Node 22 on a cloud Linux container, median time. **The 8,500 and 28,000 rows are synthetic copies** at random town positions, each with about 3 KB of Japanese and English text put together from real sentences. They are not real festivals. An iPhone has not been measured.

| | Full edition, 436 | Synthetic 8,500 | Synthetic 28,000 |
| --- | --- | --- | --- |
| Database | 0.6 MB | 23.4 MB | 76.2 MB |
| Download, gzip | 0.1 MB | 16.6 MB | 54.4 MB |
| Database with search in long texts | | 51.8 MB | 168.7 MB |
| One month of events | 0.6 ms | 3.1 ms | 10.8 ms |
| Near Akashi, 20 km | 2.4 ms | 0.7 ms | 2.3 ms |
| Map of all Japan | 0.7 ms | 18 ms | 69 ms |
| Map of Kansai | 0.7 ms | 2.9 ms | 11 ms |
| Search 祭 | 0.5 ms | 2.5 ms | 7.6 ms |
| Event page | 0.7 ms | 1.0 ms | 1.2 ms |
| Delta with 500 changed dates | | 3.9 KB | 3.9 KB |
| Apply and check that delta | | 0.4 s | 1.1 s |

Without long texts, 28,000 rows take 21.8 MB. The texts are compressed one by one. The raw numbers are in `bench/results.json` and `bench/delta-results.json`.

## Not verified

- The pages were tested over HTTP, not looked at in a browser.
- The photos were matched through Wikidata and their licences read from Commons. Nobody has looked at them one by one.
- Query times and the update steps have not run on an iPhone.
- Ads have not been tested with real ids.
- Most positions are the middle of a town, not the shrine. See [data/README.md](data/README.md).

## License

Copyright (c) 2026 Deliton Junior. The code and the design are under the [PolyForm Strict License 1.0.0](LICENSE). The source is here to read, and it is not open source:

- You may run it for noncommercial purposes, as the license defines them.
- You may not distribute it, change it or make new works based on it.
- Anything else needs written permission from Deliton Junior.

This is a summary; the [LICENSE](LICENSE) file is what counts. Data and photos that come from others keep their own licenses, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
