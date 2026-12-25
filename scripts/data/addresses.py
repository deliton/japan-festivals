from __future__ import annotations

import argparse
import re
import unicodedata
from collections.abc import Iterator
from itertools import count
from pathlib import Path

import tree
from editions import ROOT, edition

LANGS = ("ja", "en")
HAN = re.compile(r"[\u3005-\u3007\u3400-\u9fff\uf900-\ufaff]")
LATIN_MARKS = re.compile(r"[\u0300-\u036f]")
APOSTROPHES = re.compile(r"['\u2019\u02bc]")
OTHER = re.compile(r"[\W_]+")
WARD = re.compile(r"-ku\b")
EDITION = re.compile(r"第[\d一二三四五六七八九十百]+回|(?:令和|平成)\d+年度?|\b(?:19|20)\d\d年?|\b\d+(?:st|nd|rd|th)\b")


def slug(*parts: str | None) -> str:
    text = unicodedata.normalize("NFD", unicodedata.normalize("NFKC", " ".join(part for part in parts if part)))
    plain = unicodedata.normalize("NFC", APOSTROPHES.sub("", LATIN_MARKS.sub("", text)).lower())
    return OTHER.sub("-", plain).strip("-")


def is_read(place: dict, event: dict) -> bool:
    return bool(place["name_reading"] or event.get("name_reading") or not HAN.search(place["name_ja"]))


def place_name(event: dict, place: dict, lang: str) -> str:
    return place["name_en"] if lang == "en" and place["name_en"] and is_read(place, event) else place["name_ja"]


def event_name(event: dict, place: dict, lang: str) -> str:
    untitled = event["name_ja"] == place["name_ja"] and not event["title_ja"]
    if lang == "ja":
        return f"{event['name_ja']}の祭り" if untitled else event["name_ja"]
    if event["name_en"]:
        return event["name_en"]
    if event["title_en"]:
        return f"{place_name(event, place, lang)} {event['title_en']}"
    return f"festival at {place_name(event, place, lang)}" if untitled else event["name_ja"]


def town_name(town: dict, lang: str) -> str:
    return " ".join(dict.fromkeys(WARD.sub("", town["name_en"]).split(", "))) if lang == "en" else town["name_ja"]


def candidates(event: dict, place: dict, town: dict, lang: str) -> Iterator[str]:
    name = EDITION.sub("", event_name(event, place, lang))
    where = town_name(town, lang)
    held_at = "" if slug(place_name(event, place, lang)) in slug(name) else place_name(event, place, lang)
    yield slug(name, where)
    yield slug(name, held_at, where)
    yield slug(name, held_at, place[f"town_{lang}"], where)
    yield from (slug(name, held_at, where, str(number)) for number in count(2))


def taken(addresses: dict[str, dict]) -> set[str]:
    return {value for item in addresses.values() for value in (item["ja"], item["en"], *item["old"])}


def make(event: dict, place: dict, town: dict, used: set[str]) -> dict[str, str]:
    made = {}
    for lang in LANGS:
        made[lang] = next(value for value in candidates(event, place, town, lang) if value not in used)
        used.add(made[lang])
    return made


def give(catalog: dict, municipalities: list[dict], held: dict[str, dict]) -> dict[str, dict]:
    places = {place["id"]: place for place in catalog["places"]}
    towns = {town["code"]: town for town in municipalities}
    used = taken(held)
    given = {}
    for event in catalog["events"]:
        if str(event["id"]) not in held:
            place = places[event["place"]]
            given[str(event["id"])] = make(event, place, towns[place["municipality"]], used) | {"old": []}
    return given


def rename(catalog: dict, municipalities: list[dict], held: dict[str, dict], number: str) -> dict:
    before = held[number]
    others = {key: value for key, value in held.items() if key != number}
    event = [event for event in catalog["events"] if str(event["id"]) == number]
    after = give({"places": catalog["places"], "events": event}, municipalities, others)[number]
    left = [before[lang] for lang in LANGS if before[lang] != after[lang] and before[lang] not in before["old"]]
    return after | {"old": [*before["old"], *dict.fromkeys(left)]}


def read(*folders: Path) -> dict[str, dict]:
    held: dict[str, dict] = {}
    for path in (path for data in folders for path in tree.town_files(data, "addresses")):
        town = tree.read_json(path)
        if twice := sorted(held.keys() & town.keys()):
            raise ValueError(f"a festival has its address in two files: {twice[:5]}")
        held |= town
    values = [value for item in held.values() for value in {item["ja"], item["en"], *item["old"]}]
    if len(values) != len(set(values)):
        repeated = sorted({value for value in values if values.count(value) > 1})
        raise ValueError(f"an address belongs to two festivals: {repeated[:5]}")
    return held


def attach(catalog: dict, held: dict[str, dict], name: str = "open") -> None:
    missing = [event["id"] for event in catalog["events"] if str(event["id"]) not in held]
    if missing:
        command = f"python3 scripts/data/addresses.py --edition {name}"
        raise ValueError(f"{len(missing)} festivals have no address, such as {missing[:5]}. Run: {command}")
    for event in catalog["events"]:
        event["address"] = held[str(event["id"])]


def write(data: Path, code: str, changed: dict[str, dict]) -> None:
    path = tree.town_file(data, "addresses", code)
    town = tree.read_json(path, {}) | changed
    tree.write_json(path, dict(sorted(town.items(), key=lambda item: int(item[0]))))


def save(data: Path, catalog: dict, given: dict[str, dict]) -> None:
    town_of = {place["id"]: place["municipality"] for place in catalog["places"]}
    by_town: dict[str, dict] = {}
    for event in catalog["events"]:
        if str(event["id"]) in given:
            by_town.setdefault(town_of[event["place"]], {})[str(event["id"])] = given[str(event["id"])]
    for code, town in by_town.items():
        write(data, code, town)


def home_of(folders: list[Path], number: str) -> tuple[Path, str]:
    paths = ((data, path) for data in folders for path in tree.town_files(data, "addresses"))
    return next((data, path.stem) for data, path in paths if number in tree.read_json(path))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--edition", choices=("open", "full"), default="open")
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--rename", metavar="ID")
    options = parser.parse_args()
    folders = list(dict.fromkeys((edition("open", options.root).data, edition(options.edition, options.root).data)))
    catalog = tree.read_tree(*folders)
    municipalities = tree.read_json(folders[0] / "municipalities.json")
    held = read(*folders)
    if options.rename:
        changed = rename(catalog, municipalities, held, options.rename)
        write(*home_of(folders, options.rename), {options.rename: changed})
        print(f"{options.rename}: {changed['ja']}, {changed['en']}")
        return
    for data in folders:
        mine = {event["id"] for event in tree.read_rows(data)["events"]}
        part = {"places": catalog["places"], "events": [event for event in catalog["events"] if event["id"] in mine]}
        given = give(part, municipalities, held)
        save(data, part, given)
        held |= given
        print(f"{len(given)} new addresses in {data}")


if __name__ == "__main__":
    main()
