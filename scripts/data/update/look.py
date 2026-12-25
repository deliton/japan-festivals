from __future__ import annotations

import json
import re
from collections.abc import Iterator
from datetime import date
from pathlib import Path

import tree
from editions import ROOT

from update.calendar import Calendar, next_edition
from update.due import is_due
from update.pages import PageError, Pages
from update.read import keys_of, read
from update.text import lines_of

LOOKED = "looked.json"


def open_terms() -> re.Pattern:
    patterns = json.loads((ROOT / "quality" / "config.json").read_text(encoding="utf-8"))["openLicences"]
    return re.compile("|".join(f"(?:{pattern})" for pattern in patterns))


def readable_sources(sources: dict[str, dict], everything: bool) -> set[str]:
    terms = open_terms()
    return {name for name, source in sources.items() if everything or terms.fullmatch(source["terms"])}


def links_of(data: Path) -> dict[int, list[tuple[str, str]]]:
    found: dict[int, list[tuple[str, str]]] = {}
    for path in tree.town_files(data, "links"):
        for link in tree.read_json(path):
            for event in link.get("events", []):
                found.setdefault(event, []).append((link["url"], link["source"]))
    return found


def addresses(event: dict, links: dict[int, list[tuple[str, str]]], readable: set[str]) -> list[str]:
    own = [(item["url"], item["source"]) for item in event["sources"]]
    return list(dict.fromkeys(url for url, source in [*own, *links.get(event["id"], [])] if source in readable))


def observation(event: dict, place: str, url: str, lines: list[str], today: date) -> dict:
    edition = next_edition(event, today)
    reading = read(lines, keys_of(event["name_ja"], place), edition["year"], today)
    return {
        "event": event["id"],
        "url": url,
        "year": edition["year"],
        "status": reading.status,
        "start": reading.span.start.isoformat() if reading.span else None,
        "end": reading.span.end.isoformat() if reading.span else None,
        "reason": reading.reason,
    }


def failure(event: dict, url: str, reason: str, today: date) -> dict:
    empty = {"status": "failed", "start": None, "end": None, "reason": reason}
    return {"event": event["id"], "url": url, "year": next_edition(event, today)["year"]} | empty


def observe(calendar: Calendar, wanted: list[tuple[dict, list[str]]], pages: Pages, today: date) -> Iterator[dict]:
    names = calendar.place_names
    read_once: dict[str, list[str] | str] = {}
    for event, urls in wanted:
        for url in urls:
            if url not in read_once:
                try:
                    read_once[url] = lines_of(pages.read(url))
                except PageError as error:
                    read_once[url] = str(error)
            lines = read_once[url]
            if isinstance(lines, str):
                yield failure(event, url, lines, today)
            else:
                yield observation(event, names.get(event["place"], ""), url, lines, today)


def look(calendar: Calendar, sources: dict[str, dict], pages: Pages, today: date, everything: bool = False) -> dict:
    links = links_of(calendar.data)
    readable = readable_sources(sources, everything)
    looked = tree.read_json(pages.cache / LOOKED, {})
    due = [event for event in calendar.events if is_due(event, looked, today)]
    wanted = [(event, addresses(event, links, readable)) for event in due]
    return {
        "today": today.isoformat(),
        "looked": looked,
        "without_address": [event["id"] for event, urls in wanted if not urls],
        "observations": list(observe(calendar, wanted, pages, today)),
    }
