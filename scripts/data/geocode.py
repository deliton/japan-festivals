from __future__ import annotations

import csv
import json
import math
import re
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

DIGITS = "〇一二三四五六七八九十"
SHRINE_RADIUS_M = 1500
AREA_LIMIT_M = 1500
CLEAR_MARGIN_M = 1000


def clearly_nearest(places: list[dict], item: dict) -> int | None:
    near = sorted((distance_m(p["lat"], p["lon"], item["lat"], item["lon"]), p["id"]) for p in places)
    clear = len(near) == 1 or near[1][0] - near[0][0] > CLEAR_MARGIN_M
    return near[0][1] if near[0][0] <= SHRINE_RADIUS_M and clear else None


@dataclass(frozen=True)
class Position:
    lat: float
    lon: float
    precision: str
    source: str
    town_ja: str | None = None
    town_romaji: str | None = None
    qid: str | None = None


def distance_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2
    a += math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 12742000 * math.asin(math.sqrt(a))


def kanji(number: int) -> str:
    if number <= 10:
        return DIGITS[number]
    if number < 20:
        return "十" + DIGITS[number - 10]
    tens, ones = divmod(number, 10)
    return DIGITS[tens] + "十" + (DIGITS[ones] if ones else "")


def spelling(name: str) -> str:
    return name.replace("ヶ", "ケ").replace("が", "ケ").replace("ノ", "の").replace("之", "の")


class Geocoder:
    def __init__(self, folder: Path):
        self.towns: dict[str, dict[str, dict]] = defaultdict(dict)
        self.cities: dict[str, dict] = {}
        with (folder / "towns.csv").open(encoding="utf-8") as file:
            for row in csv.DictReader(file):
                self.cities.setdefault(row["city_ja"], row)
                known = self.towns[row["city_ja"]].get(spelling(row["town_ja"]))
                if known is None or known["koaza_ja"] and not row["koaza_ja"]:
                    self.towns[row["city_ja"]][spelling(row["town_ja"])] = row
        items = json.loads((folder / "wikidata.json").read_text(encoding="utf-8"))
        self.items = {item["qid"]: item for item in items}
        self.shrines = defaultdict(list)
        for item in items:
            self.shrines[item["label"]].append(item)
        self.venues = json.loads((folder / "venues.json").read_text(encoding="utf-8"))

    def numbered_town(self, towns: dict, text: str) -> dict | None:
        numbered = re.match(r"^(.*?)(\d+)(?:丁目|-)", text)
        if not numbered or int(numbered[2]) >= 40:
            return None
        return towns.get(f"{numbered[1]}{kanji(int(numbered[2]))}丁目")

    def town_group(self, towns: dict, text: str) -> tuple[dict, str] | None:
        stem = re.split(r"[\d字]", text)[0]
        for size in range(len(stem), 2, -1):
            group = [row for name, row in towns.items() if name.startswith(stem[:size])]
            if group:
                return self.centre(group)
        return None

    def town(self, city: str, address: str) -> tuple[dict, str] | None:
        towns = self.towns[city]
        text = spelling(address)
        numbered = self.numbered_town(towns, text)
        if numbered:
            return numbered, "town"
        exact = [name for name in towns if text.startswith(name)]
        if exact:
            return towns[max(exact, key=len)], "town"
        return self.town_group(towns, text)

    def centre(self, rows: list[dict]) -> tuple[dict, str] | None:
        lat = sum(float(row["lat"]) for row in rows) / len(rows)
        lon = sum(float(row["lon"]) for row in rows) / len(rows)
        spread = max(distance_m(lat, lon, float(row["lat"]), float(row["lon"])) for row in rows)
        if spread > AREA_LIMIT_M:
            return None
        return {"lat": lat, "lon": lon, "town_ja": None, "town_romaji": None}, "town_group"

    def shrines_for(self, places: list[dict]) -> dict[int, dict]:
        same_name = defaultdict(list)
        for place in places:
            if place["precision"] == "town" and place["kind"] in ("shrine", "temple"):
                same_name[re.sub(r"（.*?）", "", place["name_ja"])].append(place)
        chosen = defaultdict(list)
        for name, group in same_name.items():
            for item in self.shrines.get(name, []):
                place_id = clearly_nearest(group, item)
                if place_id is not None:
                    chosen[place_id].append(item)
        return {place_id: items[0] for place_id, items in chosen.items() if len(items) == 1}

    def locate(self, city: str, address: str) -> Position | None:
        venue = self.venues.get(address)
        if venue:
            item = self.items[venue["qid"]]
            return Position(item["lat"], item["lon"], venue["precision"], "wikidata", qid=item["qid"])
        match = self.town(city, address)
        if match is None:
            return None
        row, precision = match
        return Position(
            round(float(row["lat"]), 6),
            round(float(row["lon"]), 6),
            precision,
            "geolonia",
            row["town_ja"],
            row["town_romaji"],
        )
