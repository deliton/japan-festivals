# Pictures and histories

Everything here comes from Wikimedia Commons, Wikidata and the Japanese Wikipedia. No picture file is kept in the repository, only its address, author and licence.

| Folder | What it holds |
| --- | --- |
| `regions.json` | Where to look for each prefecture: its Wikidata item, categories and searches |
| `subjects/` | The festivals found, their articles and, once the catalogue has them, their event ids |
| `reviews/` | What a person or Claude saw in each picture: festival, place, spare or dropped, and why |
| `stories/` | Facts with article and revision, and our own text in Japanese and English written from them |
| `numbers/` | The id given to each picture page, by municipality. An id is never given again, so this file only grows |
| `images/`, `texts/`, `facts/` | Written by `build.py` from the others, for the festivals and places the catalogue knows. Those of the private catalogue go to `private/data/media/` |

A picture of a shrine is never a picture of its festival: it has the use `place` and is linked to the place alone. A picture with no named author or no open licence keeps an empty clearance and stays out of the database.

## Taking a picture out

The id of a picture is the `id` of its row in `images/`: search there for its page on Commons. When an owner asks, `python3 scripts/media/take_down.py <id>` removes the picture from `images/` and adds its page to `taken_down.json`, beside the folder it was in, so a private picture is never named in the public list. `build.py` leaves out every page on the two lists. If [THIRD-PARTY.md](../../THIRD-PARTY.md) names the picture, take that line out by hand.

Push the change: the next build of the website and the next update of the app no longer have it. Do not write in the repository who asked.

## The files written by hand

`subjects/<prefecture>.json`, by a short name in Latin letters: `name_ja`, `name_en`, `municipality`, `articles` (titles in the Japanese Wikipedia) and `events` (ids in the catalogue, empty until it has the festival).

`reviews/<prefecture>.json`, one row for each picture somebody looked at:

- `file`: its title on Commons
- `use`: `event`, `place`, `spare` (good, but shows what another one shows) or `dropped`, with the `reason`
- `of`: the short name of the festival, or the Wikidata item of the place
- `rank`: the lowest comes first. Twelve pictures of a festival are used at most
- `focus`, `caption_ja`, `caption_en`, `looked_on`
- `taken_year`, `taken_on`: only to correct a wrong date on Commons

`stories/<prefecture>/<municipality>.json`, by the same short name: `facts`, and `ja` and `en` with `about`, `history` and `history_subject`, as in the texts file. Everything a text says is in its facts.

The first picture of a festival keeps the lowest number, and the lowest number is on the card. To put a better one in front later, write it in `reviews/` and swap the two numbers in `numbers/`.

## Doing another prefecture

1. Add it to `regions.json`.
2. `python3 scripts/media/discover.py 28` finds items, articles and pictures.
3. `python3 scripts/media/details.py 28` reads the author, licence, date and size of each.
4. `python3 scripts/media/candidates.py 28` picks what may show a festival, and the main picture of each shrine and temple. `thumbnails.py 28` downloads small copies to look at.
5. `python3 scripts/media/festival_lines.py 28` pulls the festival lines out of the articles, with their revision. Write `subjects/28.json` from them and from the pictures.
6. Look at every picture and write `reviews/28.json`. Write `stories/28/` from the articles.
7. `python3 scripts/media/build.py 28 2026-12-25` writes the final files. Run it again whenever the catalogue grows.

Requests go one at a time, wait as long as the server asks and are cached outside the repository, in `MEDIA_CACHE`. Work files and thumbnails go to `MEDIA_WORK`.

## Owners to ask

[docs/permissions.md](../../docs/permissions.md) lists the owners whose photos or words stay out, why, and where to ask them. It is made from `docs/permissions.json` by `python3 scripts/media/permissions.py`, and `npm run test:data` fails when the two differ or when a closed source of `data/sources.json` has no owner there.
