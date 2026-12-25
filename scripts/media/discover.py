from __future__ import annotations

import argparse
import json
import re
import urllib.parse
from collections import defaultdict
from collections.abc import Iterable
from pathlib import Path

import client
from region import ROOT, TREES, Region, catalogue, items_of_places, load_region, write

CLASSES = {"shrine": "Q845945", "temple": "Q5393308", "festival": "Q132241", "park": "Q22698"}
PICTURE = re.compile(r"\.(jpe?g|png|tiff?|webp)$", re.IGNORECASE)
FESTIVE = re.compile(r"祭|まつり|神事|花火|matsuri|festival|danjiri|firework", re.IGNORECASE)
IN_TEXT = (
    re.compile(r"(?:ファイル|画像|File|Image)\s*:\s*([^|\]\n<>{}]+\.(?:jpe?g|png|tiff?|webp))", re.IGNORECASE),
    re.compile(r"\|\s*(?:画像|写真|image)\s*=\s*([^|\]\n<>{}\[:]+\.(?:jpe?g|png|tiff?|webp))", re.IGNORECASE),
)
WITHIN = """{ ?item wdt:P131 wd:%(area)s }
 UNION { ?town wdt:P131 wd:%(area)s . ?item wdt:P131 ?town }
 UNION { ?town wdt:P131 wd:%(area)s . ?ward wdt:P131 ?town . ?item wdt:P131 ?ward }"""
OF_CLASS = """SELECT DISTINCT ?item WHERE { hint:Query hint:optimizer "None" .
 { SELECT DISTINCT ?item WHERE { %(within)s } }
 ?item wdt:P31 ?kind . ?kind wdt:P279* wd:%(kind)s }"""
DETAILS = """SELECT ?item ?name_ja ?name_en ?image ?category ?article ?position ?town WHERE { VALUES ?item { %s }
 OPTIONAL { ?item rdfs:label ?name_ja FILTER(lang(?name_ja) = "ja") }
 OPTIONAL { ?item rdfs:label ?name_en FILTER(lang(?name_en) = "en") }
 OPTIONAL { ?item wdt:P18 ?image } OPTIONAL { ?item wdt:P373 ?category } OPTIONAL { ?item wdt:P625 ?position }
 OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://ja.wikipedia.org/> }
 OPTIONAL { ?item wdt:P131 ?place . ?place rdfs:label ?town FILTER(lang(?town) = "ja") } }"""
ABOUT = """SELECT ?item WHERE { VALUES ?article { %s } ?article schema:about ?item }"""
GENERATED = """SELECT ?asked ?title WHERE { VALUES ?asked { %(asked)s } SERVICE wikibase:mwapi {
 bd:serviceParam wikibase:api "Generator" ; wikibase:endpoint "commons.wikimedia.org" ;
 mwapi:generator "%(generator)s" ; %(parameters)s . ?title wikibase:apiOutput mwapi:title . } }"""
SINGLE = ("name_ja", "name_en", "article", "position", "town")
MANY = {"image": "images", "category": "categories"}


def file_title(name: str) -> str:
    name = urllib.parse.unquote(name).replace("_", " ").strip()
    return f"File:{name[:1].upper()}{name[1:]}"


def item_id(address: str) -> str:
    return address.rsplit("/", 1)[1]


def article_address(title: str) -> str:
    return "https://ja.wikipedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe="()!*':;@&=+$,/-._~")


def article_title(address: str) -> str:
    return urllib.parse.unquote(item_id(address)).replace("_", " ")


def pictures_in(text: str) -> set[str]:
    return {file_title(name) for pattern in IN_TEXT for name in pattern.findall(text)}


def merge_rows(items: dict[str, dict], rows: Iterable[dict[str, str]]) -> None:
    for row in rows:
        item = items[item_id(row["item"])]
        item.update({name: row[name] for name in SINGLE if name in row})
        for name, field in MANY.items():
            if name in row and row[name] not in item[field]:
                item[field].append(row[name])


def add_details(items: dict[str, dict], wanted: list[str]) -> None:
    for batch in client.batches(wanted, 200):
        merge_rows(items, client.sparql(DETAILS % " ".join(f"wd:{item}" for item in batch)))


def new_item(classes: list[str]) -> dict:
    return {"classes": classes, "images": [], "categories": []}


def items_of(region: Region) -> dict[str, dict]:
    within = WITHIN % {"area": region.wikidata}
    items: dict[str, dict] = {}
    for name, kind in CLASSES.items():
        for row in client.sparql(OF_CLASS % {"within": within, "kind": kind}):
            items.setdefault(item_id(row["item"]), new_item([]))["classes"].append(name)
    add_details(items, sorted(items))
    return items


def add_items_of_articles(items: dict[str, dict], titles: Iterable[str]) -> None:
    known = {article_title(item["article"]) for item in items.values() if "article" in item}
    missing = sorted(set(titles) - known)
    found: set[str] = set()
    for batch in client.batches(missing, 50):
        rows = client.sparql(ABOUT % " ".join(f"<{article_address(title)}>" for title in batch))
        found |= {item_id(row["item"]) for row in rows}
    fresh = sorted(found - set(items))
    items.update({item: new_item(["article"]) for item in fresh})
    add_details(items, fresh)


def add_items_of_catalogue(region: Region, items: dict[str, dict]) -> None:
    fresh: set[str] = set()
    for name in TREES:
        places = catalogue(region, ROOT / name)["places"]
        venues = {place["id"] for place in places if place["kind"] == "venue"}
        known = items_of_places(region, places)
        fresh |= {item for place, item in known.items() if place not in venues}
    fresh -= set(items)
    items.update({item: new_item(["catalogue"]) for item in fresh})
    add_details(items, sorted(fresh))


def tree(url: str, roots: Iterable[str], depth: int) -> dict[str, set[str]]:
    seen: set[str] = set()
    pages: dict[str, set[str]] = defaultdict(set)
    waiting = [(root, 0) for root in roots]
    while waiting:
        category, level = waiting.pop(0)
        if category in seen or level > depth:
            continue
        seen.add(category)
        for answer in client.mediawiki(url, list="categorymembers", cmtitle=category, cmlimit=500):
            for member in answer["query"]["categorymembers"]:
                if member["ns"] == 14:
                    waiting.append((member["title"], level + 1))
                else:
                    pages[member["title"]].add(category)
    return pages


def generated(asked: list[str], generator: str, parameters: str, size: int) -> Iterable[tuple[str, str]]:
    for batch in client.batches(asked, size):
        values = " ".join(json.dumps(value, ensure_ascii=False) for value in batch)
        query = GENERATED % {"asked": values, "generator": generator, "parameters": parameters}
        yield from ((row["asked"], row["title"]) for row in client.sparql(query) if "title" in row)


def category_members(categories: list[str], kind: str) -> Iterable[tuple[str, str]]:
    parameters = f'mwapi:gcmtitle ?asked ; mwapi:gcmtype "{kind}" ; mwapi:gcmlimit "max"'
    return generated(categories, "categorymembers", parameters, 40)


def search(terms: list[str]) -> Iterable[tuple[str, str]]:
    parameters = 'mwapi:gsrsearch ?asked ; mwapi:gsrnamespace "6" ; mwapi:gsrlimit "100" ; wikibase:limit "once"'
    return generated(terms, "search", parameters, 12)


def articles_of(titles: list[str]) -> dict[str, dict]:
    found = {}
    for batch in client.batches(titles, 50):
        for answer in client.mediawiki(
            client.WIKIPEDIA_JA,
            prop="revisions",
            rvslots="main",
            rvprop="ids|timestamp|content",
            redirects=1,
            titles="|".join(batch),
        ):
            for page in answer["query"].get("pages", []):
                if "revisions" in page:
                    revision = page["revisions"][0]
                    found[page["title"]] = {
                        "revision": revision["revid"],
                        "read_at": revision["timestamp"],
                        "text": revision["slots"]["main"]["content"],
                    }
    return found


def files_of_categories(items: dict[str, dict], files: dict[str, set[str]]) -> None:
    owners: dict[str, set[str]] = defaultdict(set)
    for item, row in items.items():
        if "park" not in row["classes"]:
            for category in row["categories"]:
                owners[f"Category:{category}"].add(item)
    names = sorted(owners)
    for category, title in category_members(names, "file"):
        files[title] |= {f"item:{item}" for item in owners[category]}
    below: dict[str, set[str]] = defaultdict(set)
    for category, title in category_members(names, "subcat"):
        if FESTIVE.search(title):
            below[title] |= owners[category]
    for category, title in category_members(sorted(below), "file"):
        files[title] |= {category} | {f"item:{item}" for item in below[category]}


def files_of(region: Region, items: dict[str, dict], articles: dict[str, dict]) -> dict[str, set[str]]:
    files: dict[str, set[str]] = defaultdict(set)
    for title, categories in tree(client.COMMONS, region.commons_categories, 6).items():
        files[title] |= categories
    for title, article in articles.items():
        for name in pictures_in(article["text"]):
            files[name].add(f"article:{title}")
    for item, row in items.items():
        for address in row["images"]:
            files[file_title(item_id(address))].add(f"main:{item}")
    files_of_categories(items, files)
    for term, title in search(list(region.searches)):
        files[title].add(f"search:{term}")
    return {title: found for title, found in files.items() if PICTURE.search(title)}


def article_titles(region: Region, items: dict[str, dict]) -> list[str]:
    titles = {title for title in tree(client.WIKIPEDIA_JA, region.wikipedia_categories, 2) if ":" not in title}
    titles |= {
        article_title(row["article"]) for row in items.values() if "article" in row and "park" not in row["classes"]
    }
    return sorted(titles)


def discover(region: Region, folder: Path) -> dict[str, int]:
    items = items_of(region)
    add_items_of_catalogue(region, items)
    articles = articles_of(article_titles(region, items))
    add_items_of_articles(items, articles)
    files = files_of(region, items, articles)
    write(folder / "items.json", items)
    write(folder / "articles.json", articles)
    write(folder / "files.json", {title: sorted(found) for title, found in sorted(files.items())})
    return {"items": len(items), "articles": len(articles), "files": len(files)}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    region = load_region(parser.parse_args().region)
    print(json.dumps(discover(region, region.work)))


if __name__ == "__main__":
    main()
