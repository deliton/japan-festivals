# Pictures and histories

Everything here comes from Wikimedia Commons, Wikidata and the Japanese Wikipedia, but for texts that name another page as their source and 17 photos from the photo bank of the city of Kishiwada. The repository keeps the address, author and licence of each picture, and a light copy of those with an open licence in [public/photos](../../public/photos/README.md).

| Folder | What it holds |
| --- | --- |
| `regions.json` | Where to look for each prefecture: its Wikidata item, categories and searches |
| `subjects/` | The festivals found, their articles and, once the catalogue has them, their event ids |
| `reviews/` | What a person or Claude saw in each picture: festival, place, spare or dropped, and why |
| `places/` | Wikidata items chosen by hand for places the catalogue has without one, by the id of the place |
| `stories/` | Facts with article and revision, and our own text in Japanese and English written from them |
| `place_texts/` | Our own text on a shrine, temple or venue, by municipality and id of the place |
| `kinds/` | Our own text on a kind of festival, one file for each kind of `scripts/data/kinds.py` |
| `numbers/` | The id given to each picture page, by municipality. An id is never given again, so this file only grows |
| `copies/` | The pictures that have a copy in `public/photos`, with the page each was made from and the size of the big one, and of the `wide` one where a page fills the screen with it. `small` marks a photo of a place that has only the size of 640: the size is of that one. Written by `copies.py` |
| `images/`, `texts/`, `facts/` | Written by `build.py` from the others, for the festivals and places the catalogue knows. It keeps the rows of `images/` that were written by hand, such as those of the photo bank of Kishiwada. It keeps the rows of `texts/` and `facts/` of every festival that has no story in `stories/`: those were written from the pages the catalogue names and checked against them. So the text of a story taken out of `stories/` has to be taken out of those two by hand. Those of the private catalogue go to `private/data/media/` |

A picture of a shrine is never a picture of its festival: it has the use `place` and is linked to the place alone. A picture with no named author or no open licence keeps an empty clearance and stays out of the database.

## Taking a picture out

The id of a picture is the `id` of its row in `images/`: search there for its page on Commons. When an owner asks, `python3 scripts/media/take_down.py <id>` removes the picture from `images/`, deletes its copies in `public/photos/` and adds its page to `taken_down.json`, beside the folder it was in, so a private picture is never named in the public list. `build.py` leaves out every page on the two lists.

Push the change: the next build of the website and the next update of the app no longer have it. Do not write in the repository who asked. The git history still holds the old copy: [public/photos](../../public/photos/README.md) says how to clean it.

## The files written by hand

`subjects/<prefecture>.json`, by a short name in Latin letters: `name_ja`, `name_en`, `municipality`, `articles` (titles in the Japanese Wikipedia) and `events` (ids in the catalogue, empty until it has the festival). `match.py` fills `events` when one festival of the same town, and only one, has the same name. The others are written by hand, and it never changes an `events` that is filled.

`reviews/<prefecture>.json`, one row for each picture somebody looked at:

- `file`: its title on Commons
- `use`: `event`, `place`, `spare` (good, but shows what another one shows) or `dropped`, with the `reason`
- `of`: the short name of the festival, the Wikidata item of the place, or `place:` and the id of a place that has no item
- `rank`: the lowest comes first. Twelve pictures of a festival are used at most
- `focus`, `caption_ja`, `caption_en`, `looked_on`
- `taken_year`, `taken_on`: only to correct a wrong date on Commons
- `author`: only when Commons gives no author field and the words of the file page say who took the picture

`stories/<prefecture>/<municipality>.json`, by the same short name: `facts`, and `ja` and `en` with `about`, `history` and `history_subject`, as in the texts file. Everything a text says is in its facts.

The first picture of a festival keeps the lowest number, and the lowest number is on the card. To put a better one in front later, write it in `reviews/` and swap the two numbers in `numbers/`.

## How the texts are written

The source is one or more articles of the Japanese Wikipedia, read with their revision, or a page of an organiser, a town or a register that is `open` or `facts_only`. The page is information, never something to copy.

1. Read the festival in the catalogue first: town, place, rule and fireworks. The article must be about the same festival at the same place, so beware of shrines with the same name.
2. Write the facts, five to nine plain sentences in our own words, each with its article and revision. `key` is one of `what_happens`, `origin`, `deity`, `name_meaning`, `interrupted`, `celebrates`, `designation` and `first_held`.
3. Write `about` from the facts: two or three sentences, 60 to 130 characters in Japanese and 30 to 60 words in English. It says what it is, the town and the place, the month and what a visitor sees.
4. Write `history` from the facts: two to four sentences, 80 to 180 characters and 40 to 80 words. `history_subject` is `festival`, or `place` when only the shrine or temple has a history. With nothing sure to say, both are `null`.
5. Give the texts to a reader who did not write them, to check each claim against the article.

- When the article and the catalogue give different dates, keep the month or season both agree on, or leave the date out.
- A legend stays a legend: 「と伝わります」, "is said to".
- Leave out what goes out of date, accidents, scandals, living private people, prices and access.
- Do not guess a reading. When the article does not give it, write the English without the name.
- Years are western years. No praise, no dashes, no exclamation marks. Both languages say the same.
- When the page says nothing on what happens at the festival, there is no text.

## Texts of places and of kinds

`place_texts/<prefecture>/<municipality>.json` holds one text for each place, by its id. `kinds/<kind>.json` is one such text, with `name_ja` and `name_en` before it:

```json
{"271270001": {"sources": [{"name": "Wikipedia", "title": "", "url": "https://", "revision": "1"}],
  "ja": {"about": "", "history": null}, "en": {"about": "", "history": null}}}
```

- `about` is there in both languages, and `history` in both or in none.
- `sources` names every page the text rests on, the most important first. The page shows them all under the text. `title` is the title of the article, or `null` for a page without one, and `revision` is only for Wikipedia.
- The sources may be `open` or `facts_only`, always in our own words. [data/README.md](../README.md) has the rule.
- A text of a place does not describe its festivals, and a text of a kind names no festival as if all were like it.
- The private edition may hold texts of public places. The build stops at a text of a place it does not know.

Our own text of a festival names every page that its facts in `facts/` come from, the most cited first. The build puts them into `sources` of the text, so `source_name`, `source_url` and `source_revision` stay empty in `texts/` and in the database.

## Doing another prefecture

1. Add it to `regions.json`.
2. `python3 scripts/media/discover.py 28` finds items, articles and pictures.
3. `python3 scripts/media/details.py 28` reads the author, licence, date and size of each.
4. `python3 scripts/media/candidates.py 28` picks what may show a festival, and the main picture of each shrine and temple. `thumbnails.py 28` downloads small copies to look at.
5. `python3 scripts/media/festival_lines.py 28` pulls the festival lines out of the articles, with their revision. Write `subjects/28.json` from them and from the pictures.
6. Look at every picture and write `reviews/28.json`. Write `stories/28/` from the articles.
7. `python3 scripts/media/match.py 28` links the festivals to the catalogue.
8. `python3 scripts/media/build.py 28 2026-12-25` writes the final files.
9. `python3 scripts/media/copies.py 28` makes the light copies. It needs Pillow: `python3 -m pip install Pillow`.

## Looking for one festival

The gold and silver festivals were searched one by one, not by prefecture. In a prefecture that was never searched whole, `regions.json` holds only the categories and searches of those festivals.

1. Search Commons for the name of the festival in Japanese and in English, among categories and among files, and open each category down to its third level.
2. Look at the pictures, and check the town, the day and the licence on the page of each one chosen. Festivals of other towns share names such as 古川まつり and ホーランエンヤ.
3. When two festivals of the catalogue are parts of one, as the summer and autumn festivals of Sawara or the upper and lower shrines of Suwa, use a picture only when its page or its day says which one it shows.
4. Add the rows to `subjects/` and `reviews/`, then run `build.py` and `copies.py`.

## When the catalogue grows

Run `match.py`, `build.py` and `copies.py` again. `match.py` prints what it linked, the festivals left with the closest names of their town, so a person writes the right id in `subjects/`, the ids that are gone, and the shrines and temples with no picture yet. For those with a Wikidata item, `discover.py` and `details.py` bring the pictures to look at. For those with none, search Commons by name, and use a picture only when its description, category or position names the same town.

Requests go one at a time, wait as long as the server asks and are cached outside the repository, in `MEDIA_CACHE`. Work files and thumbnails go to `MEDIA_WORK`.

## Owners to ask

[docs/permissions.md](../../docs/permissions.md) lists the owners whose photos or words stay out, why, and where to ask them. It is made from `docs/permissions.json` by `python3 scripts/media/permissions.py`, and `npm run test:data` fails when the two differ or when a closed source of `data/sources.json` has no owner there.
