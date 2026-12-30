from __future__ import annotations

from dataclasses import replace
from datetime import date
from pathlib import Path

import tiers
import tree

from update.calendar import Calendar, as_date, first_day, next_edition
from update.dates import Span
from update.due import is_due
from update.gather import Gathered, gather
from update.names import around_of, keys_of
from update.pages import Pages
from update.read import Reading, read
from update.text import Line

LOOKED = "looked.json"
WEEK = 7
READABLE = {"open", "facts_only"}


def readable_sources(sources: dict[str, dict]) -> set[str]:
    return {name for name, source in sources.items() if source["use"] in READABLE and source.get("announces", True)}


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
    ours = Span(as_date(edition["start"]), as_date(edition["end"])) if edition["start"] else None
    is_there = ours in reading.seen
    if reading.reason == "several_dates":
        return replace(reading, status="found", span=ours, reason="") if is_there else reading
    if reading.status != "found":
        return reading
    if reading.reason == "above":
        return given_above(reading, ours)
    return replace(reading, status="unclear", reason="another_date") if is_there and reading.span != ours else reading


def given_above(reading: Reading, ours: Span | None) -> Reading:
    if reading.span == ours:
        return replace(reading, reason="")
    return replace(reading, status="unclear", span=None, reason="several_dates")


def observation(event: dict, place: str, url: str, lines: list[Line], today: date) -> dict:
    edition = next_edition(event, today)
    keys, around = keys_of(event["name_ja"], place), around_of(event["name_ja"], place)
    reading = beside_ours(read(lines, keys, edition["year"], today, around), edition)
    return {
        "event": event["id"],
        "url": url,
        "year": edition["year"],
        "status": reading.status,
        "start": reading.span.start.isoformat() if reading.span else None,
        "end": reading.span.end.isoformat() if reading.span else None,
        "reason": reading.reason,
        "digest": reading.digest,
        "only": reading.is_only,
    }


def failure(event: dict, url: str, reason: str, today: date) -> dict:
    empty = {"status": "failed", "start": None, "end": None, "reason": reason, "digest": "", "only": False}
    return {"event": event["id"], "url": url, "year": next_edition(event, today)["year"]} | empty


def observe(event: dict, place: str, urls: list[str], gathered: Gathered, today: date) -> list[dict]:
    found = [(url, gathered.pages[url]) for url in urls]
    return [
        failure(event, url, lines, today) if isinstance(lines, str) else observation(event, place, url, lines, today)
        for url, lines in found
    ]


def ranked_events(data: Path) -> set[int]:
    return {int(number) for number, evidence in tiers.read((data,))["festivals"].items() if tiers.tier_of(evidence)}


def turn(event: dict, today: date, ranked: set[int]) -> tuple[int, bool, date]:
    day = first_day(next_edition(event, today))
    return (day - today).days // WEEK, event["id"] not in ranked, day


def due_now(calendar: Calendar, looked: dict[str, str], today: date, also: set[int]) -> list[dict]:
    ranked = ranked_events(calendar.data)
    coming = [event for event in calendar.events if next_edition(event, today)]
    due = [event for event in coming if event["id"] in also or is_due(event, looked, today, ranked)]
    return sorted(due, key=lambda event: turn(event, today, ranked))


def look(calendar: Calendar, sources: dict[str, dict], pages: Pages, today: date, also: set[int]) -> dict:
    links = links_of(calendar.data)
    readable = readable_sources(sources)
    looked = tree.read_json(pages.cache / LOOKED, {})
    wanted = [(event, addresses(event, links, readable)) for event in due_now(calendar, looked, today, also)]
    gathered = gather(pages, [url for _, urls in wanted for url in urls], open_pages(calendar, sources))
    names, seen, waiting = calendar.place_names, [], []
    from update.diagnose import diagnose
    trusted = {i["url"] for e in calendar.events for i in e["sources"] if sources[i["source"]].get("official")}
    diagnose(wanted, gathered, names, today, trusted, pages.cache.parent / "diag.jsonl")
    for event, urls in wanted:
        if gathered.has(urls):
            seen += observe(event, names.get(event["place"], ""), urls, gathered, today)
        else:
            waiting.append(event["id"])
    return {
        "today": today.isoformat(),
        "looked": looked,
        "without_address": [event["id"] for event, urls in wanted if not urls],
        "waiting": waiting,
        "reading": {"pages": len(gathered.pages), "sites": gathered.sites, "seconds": gathered.seconds},
        "observations": seen,
    }
