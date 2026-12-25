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
NUMBER = r"\s*(?:\d+|[元〇一二三四五六七八九十百]+)\s*"
EDITION = re.compile(
    rf"第{NUMBER}回(?!目)|(?:令和|平成){NUMBER}年度?|(?<!\d)20[2-4]\d(?:\s*年(?:度|(?!度|祭))|(?=\s|$))"
)
ORDINAL = re.compile(r"^\d+(?:st|nd|rd|th)\s+")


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


def lasting_name(event: dict, place: dict, lang: str) -> str:
    whole = unicodedata.normalize("NFKC", event_name(event, place, lang))
    name = EDITION.sub("", whole)
    if EDITION.search(event["name_ja"]):
        name = ORDINAL.sub("", name)
    return next((words for words in (name, whole) if slug(words)), place_name(event, place, lang))


def candidates(event: dict, place: dict, town: dict, lang: str) -> Iterator[str]:
    name = lasting_name(event, place, lang)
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
    used = taken(others)
    kept = [value for value in before["old"] if value not in used]
    return after | {"old": with_old(kept, before, {after["ja"], after["en"]} | used)}


def with_old(old: list[str], left: dict, not_these: set[str]) -> list[str]:
    values = dict.fromkeys((left["ja"], left["en"], *left["old"]))
    return [*old, *(value for value in values if value not in not_these and value not in old)]


def load_folder(data: Path) -> dict[str, dict]:
    held: dict[str, dict] = {}
    for path in tree.town_files(data, "addresses"):
        town = tree.read_json(path)
        if twice := sorted(held.keys() & town.keys()):
            raise ValueError(f"a festival has its address in two files: {twice[:5]}")
        held |= town
    return held


def load(*folders: Path) -> dict[str, dict]:
    held: dict[str, dict] = {}
    for data in folders:
        for number, item in load_folder(data).items():
            first = held.setdefault(number, item)
            if first is not item:
                held[number] = first | {"old": with_old(first["old"], item, {first["ja"], first["en"]})}
    return held


def refuse_broken(held: dict[str, dict]) -> None:
    owners: dict[str, list[str]] = {}
    for number, item in held.items():
        for value in dict.fromkeys((item["ja"], item["en"], *item["old"])):
            if value != slug(value):
                raise ValueError(
                    f"{number} has an address that no page can answer: {value}. It should be {slug(value)}"
                )
            owners.setdefault(value, []).append(number)
    for value, numbers in owners.items():
        if len(numbers) > 1:
            shown = [number for number in numbers if value in (held[number]["ja"], held[number]["en"])]
            command = f"python3 scripts/data/addresses.py --edition full --rename {(shown or numbers)[-1]}"
            raise ValueError(f"{value} belongs to two festivals: {', '.join(numbers)}. Run: {command}")


def read(*folders: Path) -> dict[str, dict]:
    held = load(*folders)
    refuse_broken(held)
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
    found = next(((data, path.stem) for data, path in paths if number in tree.read_json(path)), None)
    if not found:
        raise SystemExit(f"error: {number} has no address yet")
    return found


def visible_from(folders: list[Path], data: Path) -> dict:
    return tree.read_named(*folders[: folders.index(data) + 1])


def rename_one(folders: list[Path], municipalities: list[dict], number: str) -> None:
    data, code = home_of(folders, number)
    catalog = visible_from(folders, data)
    if number not in {str(event["id"]) for event in catalog["events"]}:
        raise SystemExit(f"error: {number} is no longer in the catalogue, so it keeps its address")
    held = load(*folders) | {number: load_folder(data)[number]}
    changed = rename(catalog, municipalities, held, number)
    write(data, code, {number: changed})
    print(f"{number}: {changed['ja']}, {changed['en']}")


def give_all(folders: list[Path], municipalities: list[dict]) -> None:
    held = read(*folders)
    for data in folders:
        mine = {event["id"] for event in tree.read_rows(data)["events"]}
        catalog = visible_from(folders, data)
        catalog["events"] = [event for event in catalog["events"] if event["id"] in mine]
        given = give(catalog, municipalities, held)
        save(data, catalog, given)
        held |= given
        print(f"{len(given)} new addresses in {data}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--edition", choices=("open", "full"), default="open")
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--rename", metavar="ID")
    options = parser.parse_args()
    folders = list(dict.fromkeys((edition("open", options.root).data, edition(options.edition, options.root).data)))
    municipalities = tree.read_json(folders[0] / "municipalities.json")
    if options.rename:
        rename_one(folders, municipalities, options.rename)
    else:
        give_all(folders, municipalities)


if __name__ == "__main__":
    main()
