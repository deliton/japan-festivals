# 日本の祭り・花火 · Japan Festivals

A website and a data service about festivals and fireworks in Japan, in Japanese and English. It says what is on near a place and when, and it says how sure the date is. It is called Yoibi (よいび) and it is open at [yoibi.jp](https://yoibi.jp). An iPhone app will ship with the same database inside and fetch only what changed.

> Status: the website is open since 29 December 2026. The iPhone app is still to come.

## Where the data lives

The source of truth is a readable JSON file per municipality, in `data/`. The SQLite database, the file the app downloads and the update files are built from them and stay out of git.

| | What | Kept in git |
| --- | --- | --- |
| `data/catalog/28/28106.json` | Places and festivals of one municipality | yes |
| `data/addresses/` | The address of each festival's page, by municipality | yes |
| `data/media/` | Photos (links and licences) and texts, by municipality | yes |
| `db/yoibi.sqlite` | The database that the site reads and the app ships with | no, built |
| `public/data/` | Manifest, whole database and deltas, for the app to download | no, built |

There are two editions. The open one is this repository: festivals from openly licensed pages, and the name, date and place of others with a link to the page they were read on. The private one adds a `private/` folder with the same tree, holding only what is not here. When the folder exists, `python3 scripts/data/build.py --edition full` builds both together, and the tests use it.

Why not commit the database: see [Measurements](#measurements). At 28,000 festivals every release would add about 45 MB to the history, and nobody could read in a pull request what changed. A change to one date here is a change to one line.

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
| `npm run data:build` | Builds the database and the files for the app. `dev`, `build` and `test` run it first |
| `python3 scripts/data/addresses.py` | Gives an address to every festival that has none. Run it after adding festivals |
| `npm test` | Unit tests for queries, search, texts and updates, on the fixed festivals of `tests/sample`, and a check of what every page of the current data says |
| `npm run test:http` | Builds the site, starts it and tests pages and API over HTTP |
| `npm run test:data` | Python tests for rules, catalogue, database and update files |
| `npm run typecheck` | Type check |
| `npm run bench`, `npm run bench:history` | Measurements |

## Layout

```
data/            Catalogue, media and reference data
scripts/data/    Rules, geocoding, database build, update files, scheduled check of the dates
src/app/         Pages and API routes
src/lib/         Queries, search, texts, update planning, delta reference code
tests/           Unit and HTTP tests, and `sample/`, the fixed festivals they read
bench/           Measurements
```

## Settings

All are optional, and an empty value counts as none. See `.env.example`. The Python build reads the environment only, not `.env.local`.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Address used in canonical links and sitemaps. Once it is not yoibi.vercel.app, that first address redirects to it. Without it, the production address that Vercel gives the project, which reaches the build only with "Enable access to System Environment Variables" ticked in the project |
| `YOIBI_DATABASE` | Database to read instead of `db/yoibi.sqlite` |
| `YOIBI_FILES_URL` | Where the app downloads files from instead of `/data/`, set at build |
| `YOIBI_PUBLISHED_URL` | Address of the live site. The build reads the data published there and writes the update file from it. Without it the app gets only the whole file |
| `NEXT_PUBLIC_AD_CLIENT`, `NEXT_PUBLIC_AD_UNIT_LIST`, `NEXT_PUBLIC_AD_UNIT_EVENT` | Ad ids. Without them no ad code is sent. Before setting them, change the privacy and support pages, which say that there are no ads |
| `NEXT_PUBLIC_CONTACT` | Email address, or an `https://` page, for questions and for owners who want a photo or text taken down. Without it the pages say that it is still to come |
| `YOIBI_OPERATOR`, `YOIBI_PRIVACY_SINCE` | Name of whoever runs the site, and the day (`2027-01-31`) the privacy page takes effect. The page says that it is a draft until both and `NEXT_PUBLIC_CONTACT` are set |
| `YOIBI_APP_PRIVACY_SINCE` | The day the privacy page of the iPhone app, `/app/privacy`, takes effect. Like the page of the site, it says that it is a draft until then. Before a release of the app that sets `YOIBI_SERVER_HOST`, changes `YOIBI_PHOTO_HOST`, shows ads, sells something or takes photos, change its text |
| `NEXT_PUBLIC_FORMS` | `1` opens the forms for photos, reports and organisers and shows the link to send a photo. Without it the report page takes reports by email at `NEXT_PUBLIC_CONTACT`, and the other two say that they are not open yet. Sending itself is not built: open them only after it is, and change the texts of the about, support and privacy pages, which say that reports come by email and that there is no form |
| `NEXT_PUBLIC_PREVIEW` | `1` lets the map page show its error states with `?map=down`, `slow`, `noscript` or `nowebgl` |
| `YOIBI_NOINDEX` | Any value asks search engines to leave the whole site out. Set at build |

### Counting visits

The production site loads the script of Vercel Web Analytics (`src/lib/visits.ts`), and no other copy of the site does. It needs Web Analytics enabled in the Vercel project, and a deployment after that: until then the script answers 404 and nothing is counted. The address is sent without its query, which holds positions and searches, and `Referrer-Policy: strict-origin` keeps the query out of the referrer. The privacy page describes all this. When it changes, set `YOIBI_PRIVACY_SINCE` to the day of the change.

### Publishing

Once the Vercel project is linked to this repository, every push to `main` is built and published. `vercel.json` keeps the other branches from building. Vercel does not wait for the checks of `main`, so only a green pull request is merged. If a build fails, the last good one stays up.

A push is not built when it changes only what the site never reads: `scripts/data/unused_by_site.txt` lists those paths, and `scripts/data/site_unchanged.sh` compares them with the last deployment. Anything that is not in the list is built, and so is a commit that somebody deploys again. A new folder that the site does not use can go in the list. The tests fail if the build or a page reads a path that is in it.

Pages that count days are made again on the first visit after an hour, and never served more than two hours old, whether or not something is published. The browser counts the days on the home page and in the list again.

The page of a festival and its share picture are made for each visit and not stored, because there are some 90,000 of them and a crawler opens most of them once. The network keeps the page for an hour and the picture for a day. The pages of the towns and wards work the same way: stored with every version of the site, they took 1.1 GB each time.

## API

Files made once at build, served without running code:

| Address | Content |
| --- | --- |
| `/data/manifest.json` | Version of the data, the whole file and the deltas |
| `/api/v1/sources` | Sources, terms and credits |
| `/places.json` | Middle of each municipality of `data/geo/towns.csv`, for "My places" on the site |

Made again after an hour:

| Address | Content |
| --- | --- |
| `/api/v1/areas` | The 47 prefectures and their municipalities, with counts. The year it counts changes on 1 October |
| `/sitemap/ja-1.xml`, `/sitemap/en-1.xml` and the numbers after them | Every page for search engines, at most 10,000 addresses in each part, because Vercel does not publish a page above 20 MB. `/sitemap-index.xml` names all the parts and `/robots.txt` names the index |
| `/llms.txt` | Main pages and what the date states mean, for AI assistants. No search engine is known to need it |

Functions that read the database:

| Address | Adds to the filters |
| --- | --- |
| `/api/v1/events` | `sort` (`date`, `best`, `distance`), `fold`, `limit`, `offset` |
| `/api/v1/events/{id}` | One festival with rule, years, past dates, sources, texts, `place_texts`, `kind` with its general texts, images, facts and the reasons for its rank (`tier_reasons`) |
| `/api/v1/days` | How many festivals each day has, `from` and `to` required |
| `/api/v1/map` | `bbox` (west, south, east, north), `zoom`. Clusters when far, single festivals when near |
| `/api/v1/search` | `q`: festivals and areas for the search field |
| `/api/v1/credits` | `q`, `ids`, `limit`, `offset`: photos with author and licence |

Filters of events, days and map: `from`, `to`, `type`, `state`, `scale`, `tier` (`bronze`, `silver` or `gold`, and everything above it), `prefecture`, `city`, `q`, `undated`, `near` (up to three points, home first), `radius_km`.

A wrong, unknown or repeated parameter answers 400 with `{"error": {"code", "parameter", "message"}}`, and a missing festival 404. The network keeps an answer until midnight in Japan, because lists start today, and a deployment empties that cache.

The code does not count requests: each function instance would only see its own share. At launch, one rate limit rule in the hosting firewall covers `/api/`.

## Addresses of the pages

`/ja/events/海神社-盆踊り-神戸市垂水区` and `/en/events/watatsumi-shrine-bon-dance-tarumi-kobe`: the name of the festival, then the town, in the language of the page. An English page says "Reading not verified" beside a name that nobody checked, and an address cannot say that, so there it keeps the name of the place in Japanese. Festivals that would share an address get the place, then the street, then a number.

An address is stored in `data/addresses/`, not worked out from the name, so correcting a name leaves it alone. `python3 scripts/data/addresses.py --rename 1012` makes a new one and keeps the former in `old`, only ever adding to that list. The number of a festival, an old address and the address of the other language answer with a permanent redirect to the current one. In the code, write links with `eventPath` from `src/lib/site.ts`.

## Pages of this week and this weekend

`/ja/this-week` and `/ja/this-weekend`, and the same under a prefecture (`/ja/areas/hyogo/this-week`) or a city (`/ja/areas/hyogo/kobe/this-week`), keep their address, and what they show follows the date in Japan. The week is seven days from today. The weekend is Saturday and Sunday with the public holidays beside them, and "this weekend" means the same days on the list, the map and the cards. The pages are made for each request, because a page kept for later could still show the days before to its first visitor.

The first sentences answer the question by themselves: how many festivals, the main ones with days, city, venue and how certain the date is, and how many dates are only expected. Then come up to eight cards, the festivals with a seal first, every festival by date with its venue (the main 200, or 100 for all Japan, when there are more), and the days that follow, so that a copy a search engine kept for some days is still useful.

Search engines get a page only while these days or the next ones have something to read: one festival with a day for a prefecture, three for a city. Where the days are empty, the page says so, says that some festivals may be missing, and names the next one, and the next one with an announced or expected date.

`/llms.txt` lists these pages for every prefecture, with the address of one text that holds all its festivals, such as `/ja/areas/osaka/festivals.txt`, and `/robots.txt` gives one address, `/sitemap-index.xml`, that names every part of the sitemap.

`/robots.txt` opens every page of the sitemap to search engines and AI assistants. It closes the addresses with filters of the calendar, the list and the map, because their combinations have no end, and the forms of each festival. `ChatGPT-User`, `Claude-User` and `Perplexity-User` open a page when a person asks, so the filters are open to them. `ClaudeBot` and `GPTBot`, which collect texts to train models, read the festivals of a prefecture as one text instead of page by page: 94 addresses instead of some 90,000. Search and the answers of ChatGPT and Claude use other names (`OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`), which get every page. `AhrefsBot` is asked to stay out. The `routes` of `vercel.json` refuse the same addresses to these three, because a refused request is not charged.

## Date states

`confirmed` means the organiser published it. `expected` means a rule or past years give it. `uncertain` means only a registry has it, or past years disagree. `month_only` never shows a day. `cancelled` stays visible. The site always prints the state, and only `confirmed` and `cancelled` dates are given to search engines as event data. A festival with a day or a month in any year is offered to search engines; one with neither stays out until something is known. Titles give the state before the date.

## Images

| `kind` | Shown as |
| --- | --- |
| `event` | Photo of the festival, no label |
| `organiser` | 主催者提供 / From the organiser |
| `visitor` | みんなの写真 / Visitor photo |
| `place` | 神社の写真, お寺の写真 or 会場の写真 / Photo of the shrine, temple or place |
| `illustration` | イラスト / Illustration, chosen by `event.motif` when the page has only a photo of the place or none |

Each image carries author, source, licence, link to the original page and `clearance`, the reason it may be used. An image enters the database only when it has a clearance and somebody looked at it (`looked_on`), so neither the site nor the app can show another one. Credits are the last block of the page.

Light copies of the photos with an open licence are in [public/photos](public/photos/README.md), so the pages do not wait for another server. For those, `url` and `image_url` are addresses on this website, such as `/photos/27/271270001-1280.webp`: an app puts the address of the website in front. A photo with no copy keeps the address on the server of its source.

## Keeping the dates right

`.github/workflows/dates.yml` is set for 01:17 in Japan every day, and also runs by hand. GitHub starts scheduled runs late, here by four to five hours so far, and may skip one, so the daily run of `indexnow.yml` fails when the pages were not read for two days. By hand it can also read the pages of every festival of the next days, due or not (`within`), and on a branch other than `main` it only reads and opens nothing. It uses no language model, no key and no paid service.

1. **What is due.** Every day a run reads the festivals whose last look is too long ago for how close they are: 3 days in the last two weeks, 12 days up to two months before, 40 days up to four months before, 120 days for the rest. The festivals of `data/tiers.json` with a rank are read every 1, 5, 20 and 60 days. A confirmed date is read again like any other, in case the festival is cancelled, and a change or a question that nobody has answered is read in every run. The closest week comes first, and in it the ranked ones. After 50 minutes the rest waits for the next run. In the summer that is about 4,000 pages a day, and a run reads some 18,000.
2. **Reading.** Only pages listed in the festival's `sources` or in `data/links/`, and never one of a source marked `not_allowed`, nor of one that never announces a date (`"announces": false`, for an encyclopedia or a list of names). 32 sites are read side by side, and each one gets at most one request a second, or fewer when its robots.txt asks for a longer pause. A robots.txt that does not answer is asked once more, and without it the site is not read. The reader follows robots.txt. It opens no PDF, no picture and no page without https. A page with an open licence is kept between runs, so an unchanged one is not downloaded again. No copy is kept of a `facts_only` page: a run takes only the date from it.
3. **Finding the date.** The festival's name has to stand on one line of the page by itself, not inside a longer name, or be the title of the page, also when it is written in another way (まつり and 祭り, with or without the place). A row of a table and an item of a list count alone, unless they say 名称 and the next ones say 日時; under a heading the reader goes as far as the next heading, and a line that says 日時 or 開催日 wins over other dates. A list may write the date above or below its headings: the first and the last heading show which. A date above a heading can only confirm the one we expect. The year must be written, or proved by the weekday together with the newest year in the page's headings or its date of update. One date is an answer. When ours stands among several, the change waits for a person, and when the page gives another day for the festival while ours stands elsewhere, it is a question. Several others, or a leftover day, say nothing and are only counted. A date whose year nothing proves is only listed in the report.
4. **Changing.** Only an official source (`"official": true` in `data/sources.json`) changes a date. A date announced as we expected becomes `confirmed`. A new date, or a cancellation said right after or before the name, is written too, but in another pull request that waits for a person to open the page and compare: a program can take the date of something else for the festival's. A page that is not the organiser's gives a day only to a festival of which we know just the month; the day is then `expected`, not confirmed, and goes there too. When a festival is over, its next edition is added from its rule, as `expected` or `uncertain`, never as confirmed.
5. **Doubt goes to a person.** A word about a cancellation, a postponement or a change is a question when it can be about this edition: it stands beside the name, or the page is about this festival, or it says that it is for all. It is not one when it names only other years, another festival or the part of the page under another festival's heading, when it only says what happens in bad weather, or when it is about refunds, tickets or applications. A word that does not tell whose it is is only counted. So is one about a festival more than 90 days ahead, which is asked when it comes closer. The words are a fixed list, and a notice inside a picture or a PDF is not seen. Pages that disagree are a question too, and so are a date that is over, more than 45 days away (15 from the month, when we have no day), or of another edition, and a different number of days. Questions are listed in one issue of this repository, the closest festival first, and not applied. To answer one, or to refuse a change, correct the festival, or only set `checked_on` to the day you looked: it does not come back until the page's date or notice changes. When its page cannot be read in a run, the issue and the pull request name the festival as still waiting.
6. **Stops.** Many unreadable pages, many moved dates, many cancellations, the same new date for several festivals of one page, or festivals that disappear make the run fail, and the pull request is a draft. A run fails too, because a passing run tells nobody, when it could read no page at all, when it ran out of time, when a pull request of the update has waited for more than 3 days (7 for the ones that need a person), or when more than one in ten festivals of the next two weeks with a page it can open has not been read in four days. The summary of the run says how many pages it read, how fast, and why the others failed.

The result is up to three pull requests, each renewed by every run until it is merged, and closed when nothing of its kind is left:

- **Confirmed by their official page** (`feature/festival-dates-confirmed`): the page gives the day we already expected. It must be the only coming date on the page or in the part about the festival, with its year written, or with the weekday that fits on a page updated in the last 120 days. The page must also give the name as we write it, on a line or as its whole title; a title that is only alike waits for a person. The run merges it by itself.
- **To compare with their page** (`feature/festival-dates-review`): days that changed or are now known, our day among other dates or on the page of a festival with a name like ours, and cancellations. It waits for a person.
- **Next editions** (`feature/festival-dates-following`): the next year of a festival that is over, from its rule, and the days of the last look. It waits for a person.

Each lists every change with the page it came from and what could not be read. GitHub holds the checks of a pull request opened by a workflow until somebody presses a button, but not the ones a workflow starts by hand, so the run starts them on the branch and waits. It merges only the commit whose checks passed, only when `main` is still the one they ran on, and never after a stop. `MERGE_CONFIRMED: "false"` in the workflow switches the merging off. When two of them change the same town, merge one and let the next run renew the other.

`python3 scripts/data/refresh.py undo 281080001` takes a confirmation back: the festival is `expected` again, and the update asks again only when its page changes. The summary of each run lists what was merged, with the page of each festival.

`checked_on` is the day a person looked, or the day the pages were read and left no question, also when they said nothing new. A run that finds nothing new writes it at most once a week, so that a pull request shows the news and not every look.

The job that reads the web can only read the repository. It hands over a small file of dates, and a second job, which checks that file against the catalogue, opens the pull requests. The repository setting "Allow GitHub Actions to create and approve pull requests" has to be on. In a public repository GitHub turns a schedule off after 60 days without activity.

```sh
python3 scripts/data/refresh.py look
python3 scripts/data/refresh.py apply
```

do the same on your computer and leave the changes in `data/`, with the texts of the pull request and of the questions in `build/refresh/`. `--part confirmed`, `review` or `following` keeps only one kind of change. With `--edition full` both work on the private edition.

## Updates for the app

1. The app ships with the database and copies it to a writable folder.
2. It reads `/data/manifest.json`. A state of the data is named by the hash of its rows, not by a number.
3. `src/lib/updates.ts` says what to do: nothing, a chain of deltas, or the whole file. The whole file comes when no chain starts at what the app holds, or when the chain would weigh more than 30% of it. When the schema changed, there is nothing to download: the next version of the app brings its own database.
4. It checks the SHA-256 of what it downloaded, applies a delta in one transaction, and compares the hash of the rows with the published one. Any mismatch rolls back, and after a delta that failed the app takes the whole file (`deltaFailed` in `planUpdate`).
5. Without a connection it keeps what it has.

Nobody writes the deltas by hand. Each build compares its database with the one that is live, writes the step between the two and carries over the earlier ones, up to 24. So a phone that skipped releases has a way forward, also after a change was undone or when two pull requests merged in any order. A phone without a way takes the whole file: that happens when two builds ran at the same time and one replaced the other, and when the tables themselves changed.

If the live files cannot be read, or do not match their checksums, the build stops instead of publishing without the deltas. If they are damaged for good, one build without `YOIBI_PUBLISHED_URL` starts again, and phones take the whole file once.

`src/lib/delta.ts` is the reference for the Swift version. Things the user saves belong in another file.

## Search

SQLite's own tokenizers do not split Japanese, and iOS does not let an app count on extensions. Text is folded (NFKC, lower case, katakana to hiragana, accents removed) and Japanese runs are cut into overlapping pairs of characters before they go into FTS5. A query is cut the same way. `data/search-cases.json` holds cases that every implementation must match. The database searches names and places. `--body-search` in `synthetic.py` measures searching the long texts as well.

## Measurements

Synthetic festivals with about 3 KB of text each, spread over all Japan; a release changes 500 dates. `npm run bench:history` and `npm run bench` repeat it. Results are in `bench/`; the time to apply an update file is only printed.

| | 8,500 festivals | 28,000 festivals |
| --- | --- | --- |
| Database, and as a download | 21.2 MB, 13.7 MB | 69.0 MB, 45.2 MB |
| Building it | 3 s | 8 s |
| Update file for 500 changed dates | 4 KB | 4 KB |
| Update file for 200 new festivals | 0.31 MB | 0.31 MB |
| History, database and download committed: growth per release | 13.6 MB | 44.6 MB |
| History, readable files: growth per release | 0.3 MB | 0.5 MB |
| Largest readable file, of 3,482 | 17 KB | 57 KB |

Almost all of the growth comes from the compressed download. An earlier run showed that git packs successive uncompressed databases well, about 40 KB per release. They stay out because nobody can review one, two branches that change one cannot be merged, and GitHub refuses files over 100 MB.

Typical times (median) on the machine that ran the bench, Node 22:

| Query | 8,500 | 28,000 |
| --- | --- | --- |
| List of a month | 2 ms | 6 ms |
| Best match within 20 km | 1 ms | 2 ms |
| Everything from today, best match for three places | 56 ms | 197 ms |
| Festivals per day, one month | 2 ms | 12 ms |
| Festivals per day, a whole year | 38 ms | 149 ms |
| Map of all Japan, everything from today | 37 ms | 175 ms |
| Map of a region, one month | 6 ms | 25 ms |
| Search field | 6 ms | 21 ms |
| Page of a festival | 2 ms | 3 ms |
| Applying an update file and checking every row | 0.2 s | 0.8 s |

## Not verified

- The pages were tested over HTTP, not looked at in a browser.
- Query times and the update steps have not run on an iPhone.
- The build has not run on the hosting service, and the first request to a cold function was not measured there.
- Ads have not been tested with real ids.
- Most positions are the middle of a town, not the shrine. See [data/README.md](data/README.md).

## License

Copyright (c) 2026 Deliton Junior. The code and the design are under the [PolyForm Strict License 1.0.0](LICENSE). The source is here to read, and it is not open source:

- You may run it for noncommercial purposes, as the license defines them.
- You may not distribute it, change it or make new works based on it.
- Anything else needs written permission from Deliton Junior.

This is a summary; the [LICENSE](LICENSE) file is what counts. Data and photos that come from others keep their own licenses, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
