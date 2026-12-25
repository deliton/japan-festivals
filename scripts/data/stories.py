from __future__ import annotations

import hashlib
import json
import re
import zlib
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import unquote

import tree
from kinds import KINDS, kind_of
from rows import packed

LANGS = ("ja", "en")
SOURCE_FIELDS = ("name", "title", "url", "revision")
SHORT = 16
ARTICLE = re.compile(r"https://\w+\.wikipedia\.org/wiki/([^?#]+)")


def read_kinds(folders: tuple[Path, ...]) -> dict[str, dict]:
    kinds = {
        path.stem: tree.read_json(path) for data in folders for path in sorted((data / "media/kinds").glob("*.json"))
    }
    if unknown := sorted(kinds.keys() - set(KINDS)):
        raise ValueError(f"texts for unknown kinds of festival: {unknown}")
    return kinds


def read_all(folders: tuple[Path, ...], folder: str) -> dict[str, dict | list]:
    return {number: found for data in folders for number, found in tree.read_numbered(data, folder).items()}


def read_fixes(folders: tuple[Path, ...], events: set[str]) -> dict[str, str]:
    fixes = {number: kind for data in folders for number, kind in tree.read_json(data / "kind_fixes.json", {}).items()}
    if wrong := sorted(number for number, kind in fixes.items() if number not in events or kind not in KINDS):
        raise ValueError(f"kind_fixes.json names unknown festivals or kinds: {wrong[:5]}")
    return fixes


def title_of(address: str) -> str | None:
    article = ARTICLE.match(address)
    return unquote(article[1]).replace("_", " ") if article else None


def pages(facts: list[dict]) -> list[dict]:
    cited = Counter(fact["source_url"] for fact in facts)
    named = {fact["source_url"]: fact for fact in facts}
    return [
        {
            "name": named[address]["source_name"],
            "title": title_of(address),
            "url": address,
            "revision": named[address]["source_revision"],
        }
        for address, _ in cited.most_common()
    ]


def with_sources(text: dict, facts: list[dict]) -> dict:
    return text | {"sources": pages(facts)} if text["origin"] == "own" else text


def attach(catalog: dict, folders: tuple[Path, ...]) -> None:
    stories, facts = read_all(folders, "media/place_texts"), read_all(folders, "media/facts")
    fixes = read_fixes(folders, {str(event["id"]) for event in catalog["events"]})
    catalog["kinds"] = read_kinds(folders)
    for place in catalog["places"]:
        place["story"] = stories.pop(str(place["id"]), None)
    names = {place["id"]: place["name_ja"] for place in catalog["places"]}
    if stories:
        raise ValueError(f"texts for unknown places: {sorted(stories)[:5]}")
    for event in catalog["events"]:
        number = str(event["id"])
        event["festival_kind"] = fixes.get(number) or kind_of(event, names[event["place"]])
        event["texts"] = [with_sources(text, facts.get(number, [])) for text in event.get("texts", [])]


def text_rows(number: int, owner: dict, story: dict) -> list[dict]:
    rows = []
    sources = [{field: source.get(field) for field in SOURCE_FIELDS} for source in story["sources"]]
    for index, lang in enumerate(LANGS):
        text = {field: story[lang][field] for field in ("about", "history")} | {"sources": sources}
        content = json.dumps(text, ensure_ascii=False).encode()
        rows.append(
            {
                "id": number * 100 + index,
                **{name: value[lang] if isinstance(value, dict) else value for name, value in owner.items()},
                "lang": lang,
                "content": packed(content),
                "content_sha256": hashlib.sha256(content).hexdigest(),
                "origin": "own",
                "source_name": sources[0]["name"],
                "source_url": sources[0]["url"],
                "source_revision": sources[0]["revision"],
                "licence": "own",
            }
        )
    return rows


def place_rows(place: dict) -> list[dict]:
    story = place.get("story")
    return text_rows(place["id"], {"place_id": place["id"]}, story) if story else []


def kind_rows(kind: str, story: dict) -> list[dict]:
    names = {lang: story[f"name_{lang}"] for lang in LANGS}
    return text_rows(zlib.crc32(kind.encode()), {"kind": kind, "name": names}, story)


def digest(rows: list[dict]) -> str | None:
    seen = [[value for name, value in row.items() if name != "content"] for row in rows]
    return hashlib.sha256(json.dumps(seen).encode()).hexdigest()[:SHORT] if rows else None


def table_rows(catalog: dict) -> dict[str, list[dict]]:
    used = {event["festival_kind"] for event in catalog["events"]}
    stories = {kind: story for kind, story in sorted(catalog.get("kinds", {}).items()) if kind in used}
    return {
        "place_text": [row for place in catalog["places"] for row in place_rows(place)],
        "kind_text": [row for kind, story in stories.items() for row in kind_rows(kind, story)],
    }


def digests(catalog: dict, tables: dict[str, list[dict]]) -> dict[int, str | None]:
    of_place, of_kind = defaultdict(list), defaultdict(list)
    for row in tables["place_text"]:
        of_place[row["place_id"]].append(row)
    for row in tables["kind_text"]:
        of_kind[row["kind"]].append(row)
    return {
        event["id"]: digest([*of_place[event["place"]], *of_kind[event["festival_kind"]]])
        for event in catalog["events"]
    }
