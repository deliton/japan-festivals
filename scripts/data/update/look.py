from __future__ import annotations

from dataclasses import dataclass, field, replace
from datetime import date
from pathlib import Path

import tree

from update.calendar import Calendar, as_date, first_day, next_edition
from update.dates import Span
from update.due import is_due
from update.names import keys_of
from update.pages import PageError, Pages
from update.read import Reading, read
from update.text import Line, lines_of

LOOKED = "looked.json"
MOST_SECONDS = 1800
READABLE = {"open", "facts_only"}


def readable_sources(sources: dict[str, dict]) -> set[str]:
    return {name for name, source in sources.items() if source["use"] in READABLE}


def open_pages(calendar: Calendar, sources: dict[str, dict]) -> set[str]:
    own = [(item["url"], item["source"]) for event in calendar.events for item in event["sources"]]
    linked = [link for links in links_of(calendar.data).values() for link in links]
    closed = {url for url, source in own + linked if sources[source]["use"] != "open"}
    return {url for url, _ in own + linked} - closed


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


def beside_ours(reading: Reading, edition: dict) -> Reading:
    if not edition["start"]:
        return reading
    ours = Span(as_date(edition["start"]), as_date(edition["end"]))
    if reading.status == "found" and reading.span != ours and ours in reading.seen:
        return replace(reading, status="unclear", reason="several_dates")
    return reading


def observation(event: dict, place: str, url: str, lines: list[Line], today: date) -> dict:
    edition = next_edition(event, today)
    reading = beside_ours(read(lines, keys_of(event["name_ja"], place), edition["year"], today), edition)
    return {
        "event": event["id"],
        "url": url,
        "year": edition["year"],
        "status": reading.status,
        "start": reading.span.start.isoformat() if reading.span else None,
        "end": reading.span.end.isoformat() if reading.span else None,
        "reason": reading.reason,
        "digest": reading.digest,
    }


def failure(event: dict, url: str, reason: str, today: date) -> dict:
    empty = {"status": "failed", "start": None, "end": None, "reason": reason, "digest": ""}
    return {"event": event["id"], "url": url, "year": next_edition(event, today)["year"]} | empty


@dataclass
class Reader:
    pages: Pages
    names: dict[int, str]
    today: date
    may_keep: set[str]
    read_once: dict[str, list[Line] | str] = field(default_factory=dict)

    def lines(self, url: str) -> list[Line] | str:
        if url not in self.read_once:
            try:
                self.read_once[url] = lines_of(self.pages.read(url, url in self.may_keep))
            except PageError as error:
                self.read_once[url] = str(error)
            except (ValueError, ArithmeticError, RecursionError):
                self.read_once[url] = "odd_page"
        return self.read_once[url]

    def observe(self, event: dict, urls: list[str]) -> list[dict]:
        found = [(url, self.lines(url)) for url in urls]
        place = self.names.get(event["place"], "")
        return [
            failure(event, url, lines, self.today)
            if isinstance(lines, str)
            else observation(event, place, url, lines, self.today)
            for url, lines in found
        ]


def closeness(event: dict, today: date) -> date:
    return first_day(next_edition(event, today))


def due_now(events: list[dict], looked: dict[str, str], today: date, also: set[int]) -> list[dict]:
    coming = [event for event in events if next_edition(event, today)]
    return [event for event in coming if event["id"] in also or is_due(event, looked, today)]


def look(calendar: Calendar, sources: dict[str, dict], pages: Pages, today: date, also: set[int]) -> dict:
    links = links_of(calendar.data)
    readable = readable_sources(sources)
    looked = tree.read_json(pages.cache / LOOKED, {})
    due = due_now(calendar.events, looked, today, also)
    wanted = [
        (event, addresses(event, links, readable)) for event in sorted(due, key=lambda row: closeness(row, today))
    ]
    reader = Reader(pages, calendar.place_names, today, open_pages(calendar, sources))
    end = pages.clock() + MOST_SECONDS
    seen, waiting = [], []
    for event, urls in wanted:
        if pages.clock() < end:
            seen += reader.observe(event, urls)
        else:
            waiting.append(event["id"])
    return {
        "today": today.isoformat(),
        "looked": looked,
        "without_address": [event["id"] for event, urls in wanted if not urls],
        "waiting": waiting,
        "observations": seen,
    }
