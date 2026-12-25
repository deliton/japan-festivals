from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from geocode import Geocoder

VENUE_WORDS = re.compile(r"[（(・、\s]")


def bare(name: str) -> str:
    return VENUE_WORDS.split(name)[0]


def titled(romaji: str | None) -> str | None:
    return romaji.title() if romaji else None


@dataclass(frozen=True)
class Town:
    code: str
    name: str
    prefecture: str


def without_town(address: str, town: Town) -> str:
    text = re.sub(r"\s", "", address).removeprefix(town.prefecture)
    short = re.sub(r"^.*郡", "", town.name)
    ward = re.sub(r"^.*市(?=.*区$)", "", town.name)
    for prefix in (town.name, short, ward):
        text = text.removeprefix(prefix)
    return text


class Positions:
    def __init__(self, folder: Path):
        self.geocoder = Geocoder(folder)

    def town_of(self, town: Town, address: str | None) -> dict:
        found = self.geocoder.town(town.name, without_town(address, town)) if address else None
        row = found[0] if found and found[1] == "town" else {}
        return {"town_ja": row.get("town_ja"), "town_en": titled(row.get("town_romaji"))}

    def venue(self, town: Town, name: str) -> dict | None:
        city = re.match(r".*?市|.*", re.sub(r"^.*郡", "", town.name))[0]
        for label in dict.fromkeys((name, f"{city}立{name}", bare(name), f"{city}立{bare(name)}")):
            items = [item for item in self.geocoder.shrines.get(label, []) if item.get("municipality") == town.code]
            if len(items) == 1:
                return items[0]
        return None

    def from_item(self, item: dict, precision: str) -> dict:
        return {
            "name_reading": item.get("kana"),
            "name_en": item.get("en"),
            "lat": round(item["lat"], 6),
            "lon": round(item["lon"], 6),
            "precision": precision,
            "position_source": "wikidata",
            "wikidata": item["qid"],
        }

    def from_address(self, town: Town, address: str) -> dict | None:
        found = self.geocoder.locate(town.name, without_town(address, town))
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

    def locate(self, town: Town, place: dict) -> dict:
        item = self.geocoder.items.get(place.get("qid") or "")
        if item and item.get("lat"):
            return self.town_of(town, place.get("address_ja")) | self.from_item(item, "point")
        item = self.venue(town, place["name_ja"])
        if item:
            precision = "venue" if place["kind"] == "venue" else "point"
            return self.town_of(town, place.get("address_ja")) | self.from_item(item, precision)
        for text in (place.get("address_ja"), place.get("town_ja")):
            found = self.from_address(town, text) if text else None
            if found:
                return found
        return {"precision": "unknown"}
