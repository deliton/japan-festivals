from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path

import tree

LAST_MONTH = 12


@dataclass
class Calendar:
    data: Path
    towns: dict[Path, dict] = field(default_factory=dict)

    def __post_init__(self):
        self.towns = {path: tree.read_json(path) for path in tree.town_files(self.data, "catalog")}

    @property
    def events(self) -> list[dict]:
        return sorted((event for town in self.towns.values() for event in town["events"]), key=lambda row: row["id"])

    @property
    def place_names(self) -> dict[int, str]:
        return {place["id"]: place["name_ja"] for town in self.towns.values() for place in town["places"]}

    def save(self) -> list[Path]:
        return [path for path, town in self.towns.items() if tree.write_json(path, town)]


def as_date(text: str) -> date:
    return date.fromisoformat(text)


def month_start(edition: dict) -> date:
    return date(edition["year"], edition["month"] or LAST_MONTH, 1)


def first_day(edition: dict) -> date:
    return as_date(edition["start"]) if edition["start"] else month_start(edition)


def last_day(edition: dict) -> date:
    if edition["end"]:
        return as_date(edition["end"])
    following = month_start(edition) + timedelta(days=31)
    return following.replace(day=1) - timedelta(days=1)


def next_edition(event: dict, today: date) -> dict | None:
    coming = [edition for edition in event["occurrences"] if last_day(edition) >= today]
    return min(coming, key=first_day, default=None)
