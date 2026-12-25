from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from urllib.parse import unquote, urlsplit

from hosts import Hosts

HAPPENED = ("held", "announced")
OWN_VOICE = ("organiser", "city")


@dataclass(frozen=True)
class Edition:
    year: int
    start: date
    end: date
    state: str
    url: str
    official: bool


@dataclass(frozen=True)
class Evidence:
    editions: list[Edition] = field(default_factory=list)
    urls: list[str] = field(default_factory=list)
    stated_by: str | None = None
    listed: bool = False
    since: int = 0

    @property
    def dated(self) -> list[Edition]:
        return [edition for edition in self.editions if edition.state in HAPPENED and edition.year >= self.since]

    @property
    def last_year(self) -> int | None:
        return max((edition.year for edition in self.editions), default=None)


def as_date(text: str | None) -> date | None:
    try:
        return date.fromisoformat(text or "")
    except ValueError:
        return None


def edition_of(item: dict, hosts: Hosts) -> Edition | None:
    start = as_date(item.get("start"))
    if start is None or hosts.source_of(item.get("url")) is None:
        return None
    end = as_date(item.get("end")) or start
    state, url = item.get("state") or "announced", item["url"]
    return Edition(start.year, start, max(start, end), state, url, hosts.is_official(url))


def overlap(one: Edition, other: Edition) -> bool:
    return one.start <= other.end and other.start <= one.end


def in_year(event: dict, hosts: Hosts, year: int) -> list[Edition]:
    listed = [event.get("date_2027") or {}, *(event.get("dates") or [])]
    found = [edition_of(item, hosts) for item in listed]
    return [edition for edition in found if edition and edition.year == year]


def is_off(edition: Edition) -> bool:
    return edition.official and edition.state not in HAPPENED


def announced_next(event: dict, hosts: Hosts, year: int) -> Edition | None:
    found = in_year(event, hosts, year)
    off = [edition for edition in found if is_off(edition)]
    on = [edition for edition in found if edition.state in HAPPENED]
    standing = [edition for edition in on if not any(overlap(edition, other) for other in off)]
    official = [edition for edition in standing if edition.official]
    return next(iter([*official, *off, *standing]), None)


def editions_of(event: dict, hosts: Hosts) -> list[Edition]:
    found = [edition_of(item, hosts) for item in event.get("dates") or []]
    return sorted((item for item in found if item), key=lambda item: (item.start, item.end))


def stated_by(event: dict, hosts: Hosts) -> str | None:
    if event.get("rule_text") and hosts.is_official(event.get("rule_url")):
        return event["rule_url"]
    for source in event.get("sources") or []:
        if (
            "rule" in (source.get("gives") or [])
            and source.get("from") in OWN_VOICE
            and hosts.is_official(source["url"])
        ):
            return source["url"]
    return None


def page_of(url: str | None) -> str:
    parts = urlsplit(url or "")
    return unquote(f"{(parts.hostname or '').replace('.m.', '.')}{parts.path}").rstrip("/")


def gives_day(source: dict) -> bool:
    return source.get("from") == "encyclopedia" and bool({"date", "rule"} & set(source.get("gives") or []))


def is_listed(event: dict, editions: list[Edition], hosts: Hosts) -> bool:
    dated = {page_of(edition.url) for edition in editions}
    written = bool(event.get("rule_text")) and page_of(event.get("rule_url")) not in dated
    known = [
        source["url"]
        for source in event.get("sources") or []
        if gives_day(source) and page_of(source["url"]) not in dated
    ]
    pages = [*known, *([event.get("rule_url")] if written else [])]
    return any(hosts.source_of(page) for page in pages)


def pages_of(event: dict, editions: list[Edition], hosts: Hosts) -> list[str]:
    named = [source.get("url") for source in event.get("sources") or []]
    extra = [event.get("rule_url"), *(edition.url for edition in editions[-1:])]
    pages = [*named, *extra, (event.get("date_2027") or {}).get("url")]
    return list(dict.fromkeys(page for page in pages if page and hosts.source_of(page)))


def evidence_of(event: dict, hosts: Hosts) -> Evidence:
    editions = editions_of(event, hosts)
    return Evidence(
        editions,
        pages_of(event, editions, hosts),
        stated_by(event, hosts),
        is_listed(event, editions, hosts),
        int(event.get("rule_since") or 0),
    )
