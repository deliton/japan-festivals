from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from geocode import Geocoder, distance_m

FAR_M = 1500
VENUE_WORDS = re.compile(r"[（(・、\s]")


def bare(name: str) -> str:
    return VENUE_WORDS.split(name)[0]


def titled(romaji: str | None) -> str | None:
    return romaji.title() if romaji else None


def is_far(one: dict, other: dict) -> bool:
    return distance_m(one["lat"], one["lon"], other["lat"], other["lon"]) > FAR_M


@dataclass(frozen=True)
class Town:
    code: str
    name: str
    prefecture: str


def without_town(address: str, town: Town) -> str:
    text = re.sub(r"\s", "", address).removeprefix(town.prefecture)
    short = re.sub(r"^.*?郡", "", town.name)
    ward = re.sub(r"^.*市(?=.*区$)", "", town.name)
    for prefix in (town.name, short, ward):
        text = text.removeprefix(prefix)
    return text


class Positions:
    def __init__(self, folder: Path):
        self.geocoder = Geocoder(folder)

    def town_of(self, written: dict | None) -> dict:
        return {key: (written or {}).get(key) for key in ("town_ja", "town_en")}

    def venue(self, town: Town, place: dict) -> dict | None:
        name = place["name_ja"]
        city = re.match(r".*?市|.*", re.sub(r"^.*?郡", "", town.name))[0]
        labels = [name, f"{city}立{name}"]
        if place["kind"] == "venue":
            labels += [bare(name), f"{city}立{bare(name)}"]
        for label in dict.fromkeys(labels):
            items = [item for item in self.geocoder.shrines.get(label, []) if item.get("municipality") == town.code]
            if len(items) == 1:
                return items[0]
        return None

    def names_of(self, item: dict | None) -> dict:
        return {"name_reading": item.get("kana"), "name_en": item.get("en")} if item else {}

    def from_item(self, item: dict, precision: str) -> dict:
        return self.names_of(item) | {
            "lat": round(item["lat"], 6),
            "lon": round(item["lon"], 6),
            "precision": precision,
            "position_source": "wikidata",
            "wikidata": item["qid"],
        }

    def from_address(self, town: Town, address: str) -> dict | None:
        text = without_town(address, town)
        tries = (self.geocoder.locate(town.name, start + text) for start in ("", "大字", "字"))
        found = next((position for position in tries if position), None)
        if found is None:
            return None
        return {
            "town_ja": found.town_ja,
            "town_en": titled(found.town_romaji),
            "lat": found.lat,
            "lon": found.lon,
            "precision": found.precision,
            "position_source": found.source,
            "wikidata": found.qid,
        }

    def written(self, town: Town, place: dict) -> dict | None:
        texts = (place.get("address_ja"), place.get("town_ja"))
        found = [position for text in texts if text and (position := self.from_address(town, text))]
        exact = [position for position in found if position["precision"] == "town"]
        return next(iter([*exact, *found]), None)

    def locate(self, town: Town, place: dict) -> dict:
        written = self.written(town, place)
        given = self.geocoder.items.get(place.get("qid") or "")
        item = given or (None if place.get("namesake") else self.venue(town, place))
        if item is None or (written and is_far(written, item)):
            return {"precision": "unknown"} | self.names_of(given) | (written or {})
        precision = "venue" if place["kind"] == "venue" and not given else "point"
        return self.town_of(written) | self.from_item(item, precision)
