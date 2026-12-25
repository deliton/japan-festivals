from __future__ import annotations

from dataclasses import dataclass

import projection
from evidence import Evidence, announced_next, evidence_of
from hosts import Hosts
from motifs import MOTIFS
from names import name_of, readable

CATEGORIES = ("shrine", "temple", "community", "city", "fireworks")
SCALES = ("neighbourhood", "regional", "national")


@dataclass(frozen=True)
class Setting:
    hosts: Hosts
    titles: dict[str, str]
    checked_on: str


@dataclass(frozen=True)
class Verdict:
    row: dict
    held_because: str | None
    evidence: Evidence


def one_of(value: str | None, allowed: tuple[str, ...], default: str) -> str:
    return value if value in allowed else default


def named(event: dict, twice: set[str], setting: Setting) -> dict:
    name, title = name_of(event, twice)
    reading = readable(event, setting.hosts)
    return {
        "name_ja": name,
        "name_reading": reading,
        "name_en": event.get("name_en") if reading else None,
        "title_ja": title,
        "title_en": setting.titles.get(title or ""),
        "highlight_ja": None,
    }


def kind_of(event: dict) -> dict:
    fireworks = event["type"] == "fireworks"
    return {
        "type": "fireworks" if fireworks else "matsuri",
        "has_fireworks": fireworks or bool(event.get("has_fireworks")),
        "category": one_of(event.get("category"), CATEGORIES, "community"),
        "scale": one_of(event.get("scale"), SCALES, "neighbourhood"),
        "motif": "fireworks" if fireworks else one_of(event.get("motif"), MOTIFS, "general"),
    }


def sources_of(evidence: Evidence, setting: Setting) -> list[dict]:
    hosts = setting.hosts
    links = {hosts.link_of(url): hosts.source_of(url) for url in evidence.urls}
    return [{"source": name, "url": url, "checked_on": setting.checked_on} for url, name in links.items()]


def official_url(event: dict, hosts: Hosts) -> str | None:
    url = event.get("official_url")
    return hosts.link_of(url) if hosts.source_of(url) else None


def judge(event: dict, ended: set[str], twice: set[str], setting: Setting) -> Verdict:
    evidence = evidence_of(event, setting.hosts)
    found = projection.forecast(event, evidence, announced_next(event, setting.hosts, projection.NEXT_YEAR))
    due = projection.due_year(event, evidence)
    following = projection.next_occurrence(found, setting.checked_on, due)
    row = {
        **named(event, twice, setting),
        "official_url": official_url(event, setting.hosts),
        "wikidata": None,
        **kind_of(event),
        "rule": found.rule,
        "every_years": projection.interval(event),
        "basis": found.basis,
        "stability": found.stability,
        "occurrences": [*projection.this_year(evidence, setting.checked_on), following],
        "past": projection.past(evidence),
        "sources": sources_of(evidence, setting),
    }
    return Verdict(row, projection.reason_to_hold(event, evidence, found, ended), evidence)
