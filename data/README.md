# Festival data

| File | Content | Written by |
| --- | --- | --- |
| `catalog/<prefecture>/<municipality>.json` | Places and festivals of one municipality | by hand, collectors and the scheduled update |
| `addresses/<prefecture>/<municipality>.json` | Address of each festival's page in both languages, and its old ones | `scripts/data/addresses.py` |
| `media/images/<prefecture>/<municipality>.json` | Photos: links, authors, licences | collectors, looked at by a person |
| `media/texts/<prefecture>/<municipality>.json` | Descriptions and histories, by festival | by hand |
| `media/place_texts/<prefecture>/<municipality>.json` | What a shrine, temple or venue is, by the id of the place | by hand |
| `media/kinds/<kind>.json` | What festivals of one kind are like in general | by hand |
| `kind_fixes.json` | The kind of a festival whose name misleads the rules, by its id | by hand |
| `media/subjects/`, `media/reviews/`, `media/stories/` | What the photos and texts are made from, described in [media/README.md](media/README.md) | `scripts/media` and whoever looked at the photos |
| `prefectures.json` | The 47 prefectures and their regions | by hand |
| `municipalities.json` | Municipality codes and names, the city of each ward, and the day the town was looked through | by hand |
| `tiers.json` | Why a festival is gold, silver or bronze, by its id: heritage, lists, Wikipedia articles, crowds and television, each with its page | by hand |
| `titles_en.json` | English for generic festival titles such as 秋祭り | by hand |
| `names_en.json` | English names of festivals that have an item of their own in Wikidata, by festival id. They fill an empty `name_en` and `wikidata` | Wikidata, CC0 1.0, chosen by hand |
| `sources.json` | Each source, its terms, what may be used from it, the credit it needs, `official` when it is an organiser or a city hall, and `"announces": false` when it never announces a date, so the update does not read it | by hand |
| `geo/towns.csv` | Town points of Kobe and Akashi, cut from Geolonia's `latest.csv` | Geolonia, CC BY 4.0 |
| `geo/wikidata.json` | Shrines, temples and venues of the area, from the Wikidata Query Service | Wikidata, CC0 1.0 |
| `geo/venues.json` | Which Wikidata item stands for a venue without a street address | by hand |
| `geo/27/` | The same three files for Osaka Prefecture. `wikidata.json` also says the municipality, by the nearest town point | `scripts/collect/geography.py` |
| `links/<prefecture>/<municipality>.json` | Pages worth opening again for each municipality: `id`, `url`, `source`, `events`, `kind`, whether they give days or rules (`dates`), `newest_year`, and `index`: the page where next year's edition appears, which is the page itself when it is renewed at the same address, and null when nobody found it. For whoever reads the year again: open the index pages first. The scheduled update does not follow them | `scripts/collect/compile.py` |
| `search-cases.json` | Search tokens that the Python, TypeScript and Swift code must all agree on | by hand |
| `ranking-cases.json` | Festivals with the order of "Best match" and "By date" on several days and for several places, which the website and the app must both give. `days` is the score of each one in the order of `best`, without its sign | by hand |

New ids are the municipality code times 10,000 plus a counter. An id never changes meaning and is never used again. After adding festivals, run `python3 scripts/data/addresses.py`: the build stops when one has no address. What may not be here stays in the private edition, which has the same tree and repeats nothing from here. An address that came from the shrine registry is left empty, and the town stays.

## What may be used from a source

`use` in `sources.json` is one of three:

| `use` | When | What may be here |
| --- | --- | --- |
| `open` | Its terms are an open licence, listed in `quality/config.json` | Everything, with its credit |
| `facts_only` | It has no open licence: all rights reserved, or nothing said | The name of the festival, its date with the rule, and its place, with a link to the page. Facts behind a text of our own, in our own wording, with the page named |
| `not_allowed` | Its terms forbid reproduction, as in Walkerplus and Jorudan | Nothing, not even a fact or a link |

- `terms` is the licence, or `reserved` or `unstated`. Read the terms of a site before adding it. When they forbid reproduction, it is `not_allowed`.
- `match` is the domain of the source and counts for its subdomains, with or without `www.`. The page of each source has to be on it, and a page of a listed site cannot be called `other`. `other` is for a site not listed here, and is `facts_only`.
- When a festival has one `facts_only` source, `highlight_ja` and any other field with words of the page stay empty, even with an open source beside it. Put what the open source says in `facts`, with its name.
- A name, title or address of such a festival is a name: up to 40 characters in Japanese and 80 in Latin letters or kana reading, with no `。`, no `、` and no hour. A description that is short enough to look like a name still passes, so do not write one.
- `type`, `has_fireworks`, `category`, `scale` and `motif` are our own sorting. Take them from the name, the kind of place or an open source, never from the words of a `facts_only` page. The check cannot see where they came from.
- A text on such a festival needs its facts in `media/facts/`, each with its page.
- A row of `links/` to a `facts_only` page holds no words, only the address and codes.
- `facts` come from `open` sources only.
- `tiers.json` may use `open` and `facts_only` pages: a crowd, a year or a designation is a fact, and the sentence the reader sees is written by `scripts/data/tiers.py`, with the page named.
- Our own texts, in `media/texts/`, `media/place_texts/` and `media/kinds/`, may be written from `open` and `facts_only` pages: a fact belongs to nobody, its wording does. Read, put the page away, and write it anew. The page is named in `media/facts/` or in `sources` of the text, and the reader sees it under the text. A page of a site not listed here counts only when a festival names it as `other`. Nothing comes from a `not_allowed` page.
- A photo from a `facts_only` site needs the written permission of its owner. The exception is a photo bank whose rules allow the use with a credit: `photos` of that source names its pages, the folder of its files, the credit line and the day the project accepted the rules, and the check holds each photo to them. Such a photo has `clearance` `site_terms`.

`python3 scripts/quality/run.py repository` checks all the rest of this.

## Gold, silver and bronze

A rank says how far a festival is worth travelling. `scripts/data/tiers.py` works it out at build from `tiers.json`, and a festival without evidence there has none.

Three signs of fame count: it is an Important Intangible Folk Cultural Property, it is on a list such as Japan's three great festivals, and it has its own article in four or more Wikipedias. The crowd is the newest published figure. An event longer than two weeks counts two weeks of it.

| Rank | A festival has it with |
| --- | --- |
| Gold | Two signs and more than 30,000 people, or one sign and 300,000 |
| Silver | Two signs, or one sign and 30,000 people, or 500,000 people alone |
| Bronze | One sign, or 100,000 people alone, or an article in the Japanese Wikipedia, unless fewer than 10,000 people come |

National television lifts a festival to silver. `unmissable` says whether it is worth a trip from another part of Japan by itself: `true` lifts a festival on national television to gold, and `false` keeps in silver one that the table would make gold. That word is a choice of the owner of the project, never of a script. Few festivals have it.

## The three levels of text

The page of a festival shows up to three texts, and says of each what it is about:

1. This festival: `media/texts/`.
2. Its shrine, temple or venue: `media/place_texts/`, one text for all the festivals held there. When it exists, a history in `media/texts/` with `history_subject` `place` is not shown.
3. Its kind of festival: `media/kinds/`, for example what a bon dance is. The page says that this is general and that this festival may differ.

Without a text of the first level the page says so. Never write in the first what is only true of the third.

The kind is worked out at build by `scripts/data/kinds.py`: an ordered list of patterns over the name and the title of the festival without the name of its place, then `motif`, then the season and the kind of place. The first match wins, so the special comes before the general. When a kind is wrong, correct a pattern and add the name to `scripts/data/tests/test_kinds.py`. `kind_fixes.json` is for a name that says nothing true about the festival. Every kind has one file in `media/kinds/`, and every file there its kind: a test compares them.

## How a prefecture is collected

1. Somebody reads the pages of each municipality and writes one file for each, outside this repository: every page, and every festival with its dates, quotes, doubts and own words. `ledger.json` beside them keeps the ids, and it only grows. The first compile writes the id into that file too, so a festival or a place can be renamed there and keep it.
2. `npm run collect:check -- <folder>/found` compares weekdays in the quotes with the calendar and the rule with every known year.
3. `npm run collect:compile -- 27 <folder>` writes `catalog/`, `links/` and `surveyed_on` from them. Quotes, descriptions and doubts go to `<folder>/notes` and never here. An edition that the scheduled update looked at later than the collected file stays as the update left it.

`npm run test:data` stops when a festival looks entered twice: the same place name in the same town, the same name of the rite at one place, or one fireworks display under two cities, when their first days agree within a day in every year known for both. Two shrines pass when the registry or Wikipedia has a page for each: 明石市林二丁目 really has three 恵比須神社, and the registry gives each its own street address.

What the last step decides for the next year:

| State | When |
| --- | --- |
| `confirmed` | An organiser or a city hall published that day |
| `expected` | The organiser or the city states the rule, two years agree with it, or an independent page states it and one recent year agrees |
| `uncertain` | Only an encyclopedia or a registry gives it, the rule is stated and nobody saw an edition since 2023, an older year left the rule, or two rules fit the known years and give different days. The other day is in `alternative_start` |
| `month_only` | One year is known and no source states the rule, or the newest one left the rule. Within three days of the edge of a month, not even the month is said |
| `cancelled` | An organiser or a city hall called the edition off |

A reading, and an English name spelled from it, enter only when a page gives the reading. Guesses stay in the notes.

A rule has to state the day, or to fit two known years. Two codes hold spans around a weekday: `WD:8:4:5:-1:0` is the fourth Saturday of August (weekday 5, counted from Monday as 0) and the day before, and `NEAR:8:20:5:0:0` the Saturday nearest 20 August. When another rule of the same kind fits the same years and gives another day next year, such as the last Saturday beside the fourth, the date is `uncertain` and both days are shown. The two kinds are not compared with each other. Tried on the years already known, a rule that fitted two years gave the right day of the following edition 4 times in 5, one that fitted three 9 times in 10, and one guessed from a single year 6 times in 10. So nobody guesses a rule from a single year. A rite of setsubun has its day by its name.

When a source says that the rule changed, `rule_since` gives its first year, and older editions stay on record without counting against it.

A festival held every second or third year has `every_years` in the collected file, and its next edition is counted from the last one known.

Kept private: festivals marked doubtful, those that happened once, those whose place is not known, those with no date, rule or month, those last seen before 2024 without a page that states the rule, and those known only from sites in `scripts/collect/hosts.json`, whose terms nobody has read or which refuse copies. For a site that asks for links to its front page only, the link is the front page.

`python3 scripts/collect/reduce.py 28 <private data>` brought the older study of Akashi and Kobe here. It is run once: a second run writes the festivals again as the study had them, without what the scheduled update changed since. When one of the sources of a festival may not be used, its past days leave with it, because the study does not say which page gave which day, and the state goes down to `uncertain` unless the city states the rule. A festival whose date rests on past days alone is then left out.

The numbers below are for Akashi and Kobe, both editions together, on 25 December 2026.

## Date states

| State | Entries | Meaning |
| --- | --- | --- |
| `confirmed` | 6 | The organiser published the 2027 date |
| `expected` | 184 | A source states the rule, or past dates give it |
| `uncertain` | 234 | Only the shrine registry has a date (220), or past years do not follow one rule (14) |
| `month_only` | 13 | No day is known |

The study and the design brief count 235 and 12. The registry gives 東尻池長田神社 only 「6月中旬」, so it has no day and is `month_only` here. 前開下大歳神社 has no month either: its `month` is empty.

`rule.basis` says where the date comes from and `rule.stability` whether a later year confirmed it. For 八坂神社 (東灘区) the rule says 4 May and the 2026 date on record is 3 May.

## Positions

| Precision | Places | Meaning |
| --- | --- | --- |
| `point` | 66 | The shrine itself, from Wikidata |
| `venue` | 21 | The park, school or street where it is held, from Wikidata |
| `nearby` | 5 | A station or another landmark beside the place |
| `town` | 307 | The representative point of the 町丁目 or 大字 |
| `town_group` | 2 | The middle of a few neighbouring towns |
| `unknown` | 13 | No position. The event is in lists and search, not on the map or in "near me" |

For the 66 places that have both, the town point is 94 m from the shrine in the middle case, and more than 587 m in one case out of ten. Rural 大字 are the worst. The map must not draw a `town` point as an exact pin.

The Ministry's own block-level file (街区レベル位置参照情報) would place most of them within a block. Its download page asks the person to agree to terms, so it was not fetched.

A Wikidata item is used only when its name equals the shrine's, it lies within 1.5 km of the town point, and no other shrine of that name is almost as near.

A parade or a festival held all over a town has no single place. It gets the point of its start, of its main venue or of a landmark on its way, as `nearby`, so the map shows it as an approximate point.

## Photos

For Akashi and Kobe, in the public edition:

| Entries of the calendar | Photos |
| --- | --- |
| 1 | Photo of the festival itself: 長田神社 節分祭・古式追儺式 |
| 68 | Photo of the shrine or temple, the one above included |
| 361 | None. They wait for an illustration |

No entry has a photo from an organiser or a visitor, and no illustration exists yet. 55 entries have a known type (`motif`), 382 use `general`. One photo found on Commons is held back: a photo of the Kobe Luminarie, because it shows a light sculpture that someone else holds rights in.
