from __future__ import annotations

import argparse
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

from region import MEDIA, ROOT, TREES, Region, catalogue, items_of_places, load_region, names_of_place, read, write

BRACKETS = re.compile(r"[（(].*?[）)]")
SPACES = re.compile(r"[\s・「」『』~〜-]")
FESTIVAL = re.compile(r"まつり|祭り")
SHARED = 0.5
SHOWN = 4


def key(name: str) -> str:
    name = BRACKETS.sub("", unicodedata.normalize("NFKC", name))
    return FESTIVAL.sub("祭", SPACES.sub("", name))


def names_of(event: dict, place: str) -> set[str]:
    name = key(event["name_ja"])
    where = key(place)
    return {name, where + name.replace(where, "")}


def pairs(text: str) -> set[str]:
    return {text[start : start + 2] for start in range(len(text) - 1)}


def likeness(name: str, event: dict, place: str) -> float:
    wanted = pairs(key(name))
    return len(wanted & pairs(key(place) + key(event["name_ja"]))) / max(1, len(wanted))


def towns_of(known: dict[str, list[dict]]) -> dict[str, list[tuple[dict, str]]]:
    places = {place["id"]: place for place in known["places"]}
    towns = defaultdict(list)
    for event in known["events"]:
        place = places[event["place"]]
        towns[place["municipality"]].append((event, place["name_ja"]))
    return towns


def same_name(subject: dict, events: list[tuple[dict, str]]) -> int | None:
    found = [event["id"] for event, place in events if key(subject["name_ja"]) in names_of(event, place)]
    return found[0] if len(found) == 1 else None


def closest(subject: dict, events: list[tuple[dict, str]]) -> list[str]:
    marks = [(likeness(subject["name_ja"], event, place), event, place) for event, place in events]
    marks = sorted((mark for mark in marks if mark[0] >= SHARED), key=lambda mark: -mark[0])
    return [f"{event['id']} {event['name_ja']} ({place})" for _, event, place in marks[:SHOWN]]


def link(subjects: dict[str, dict], towns: dict[str, list[tuple[dict, str]]]) -> tuple[list[str], list[str]]:
    linked, left = [], []
    for name, subject in subjects.items():
        events = towns.get(subject["municipality"], [])
        if subject["events"] or not events:
            continue
        found = same_name(subject, events)
        if found:
            subject["events"] = [found]
            linked.append(f"{name}: {subject['name_ja']} = {found}")
        else:
            left.append("\n    ".join([f"{name}: {subject['name_ja']}", *closest(subject, events)]))
    return linked, left


def without_picture(known: dict[str, list[dict]], items: dict[int, str], reviews: list[dict]) -> list[str]:
    seen = {row["of"] for row in reviews if row["use"] == "place"}
    return [
        f"{place['id']} {place['name_ja']} {items.get(place['id'], 'no item')}"
        for place in known["places"]
        if place["kind"] != "venue" and seen.isdisjoint(names_of_place(place["id"], items))
    ]


def match(region: Region, root: Path = ROOT, media: Path = MEDIA) -> dict[str, list[str]]:
    path = media / "subjects" / f"{region.code}.json"
    subjects = read(path)
    trees = [catalogue(region, root / tree) for tree in TREES]
    known = {table: [row for tree in trees for row in tree[table]] for table in ("events", "places")}
    ids = {event["id"] for event in known["events"]}
    linked, left = link(subjects, towns_of(known))
    write(path, subjects)
    items = items_of_places(region, known["places"], media)
    return {
        "linked now": linked,
        "to decide by hand": left,
        "gone from the catalogue": [
            f"{name}: {event}" for name, subject in subjects.items() for event in subject["events"] if event not in ids
        ],
        "shrines and temples without a picture": without_picture(
            known, items, read(media / "reviews" / f"{region.code}.json")
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    for title, lines in match(load_region(parser.parse_args().region)).items():
        print(f"{title}: {len(lines)}", *lines, "", sep="\n  ")


if __name__ == "__main__":
    main()
