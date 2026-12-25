from __future__ import annotations

import argparse
import json
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import unquote

from credit import described, page_address
from region import (
    MEDIA,
    ROOT,
    TREES,
    Region,
    catalogue,
    items_of_places,
    load_region,
    names_of_place,
    read,
    write,
)

MOST_PER_FESTIVAL = 12
SHOWN = ("event", "place")
OWN = {"origin": "own", "source_name": None, "source_url": None, "source_revision": None, "licence": "own"}


@dataclass
class Links:
    events: dict[str, list[int]] = field(default_factory=dict)
    places: dict[str, list[int]] = field(default_factory=dict)
    towns: dict[str, str] = field(default_factory=dict)


@dataclass(frozen=True)
class Sources:
    details: dict[str, dict]
    numbers: dict[str, dict[str, int]]
    today: str
    gone: set[str]


def links_of(subjects: dict[str, dict], known: dict[str, list[dict]], items: dict[int, str]) -> Links:
    links = Links()
    ids = {event["id"] for event in known["events"]}
    for name, subject in subjects.items():
        links.events[name] = [event for event in subject["events"] if event in ids]
        links.towns[name] = subject["municipality"]
    for place in known["places"]:
        for name in names_of_place(place["id"], items):
            links.places.setdefault(name, []).append(place["id"])
            links.towns[name] = place["municipality"]
    return links


def taken_down(root: Path) -> set[str]:
    lists = [root / tree / "media" / "taken_down.json" for tree in TREES]
    return {unquote(row["page_url"]) for path in lists if path.exists() for row in read(path)}


def chosen(reviews: list[dict], links: Links) -> dict[str, list[dict]]:
    towns: dict[str, list[dict]] = defaultdict(list)
    used: dict[str, int] = defaultdict(int)
    for row in sorted((row for row in reviews if row["use"] in SHOWN), key=lambda row: (row["use"], row["rank"])):
        linked = (links.events if row["use"] == "event" else links.places).get(row["of"])
        if not linked or used[row["of"]] >= MOST_PER_FESTIVAL:
            continue
        used[row["of"]] += 1
        towns[links.towns[row["of"]]].append(row | {"linked": linked})
    return towns


def image_of(row: dict, sources: Sources) -> dict:
    image = described(row["file"], sources.details[row["file"]], row.get("author"))
    image |= {name: row[name] for name in ("taken_year", "taken_on") if name in row}
    note = image.pop("note")
    is_event = row["use"] == "event"
    return {
        "kind": row["use"],
        "events": row["linked"] if is_event else [],
        "places": [] if is_event else row["linked"],
        "motif": None,
        "caption_ja": row["caption_ja"],
        "caption_en": row["caption_en"],
        **image,
        "is_cropped": False,
        "changes": None,
        "focus": row["focus"],
        "credit_line": None,
        "clearance": None if note else "licence",
        "cleared_on": None if note else sources.today,
        "looked_on": row["looked_on"],
        "note": note,
    }


def joined(images: list[dict]) -> list[dict]:
    pages: dict[str, dict] = {}
    for image in images:
        first = pages.setdefault(image["page_url"], image)
        if first is not image:
            for table in ("events", "places"):
                first[table] = sorted({*first[table], *image[table]})
    return list(pages.values())


def numbered(images: list[dict], numbers: dict[str, int], town: str) -> list[dict]:
    rows = []
    for image in images:
        if image["page_url"] not in numbers:
            numbers[image["page_url"]] = max(int(town) * 10000, *numbers.values(), 0) + 1
        rows.append({"id": numbers[image["page_url"]], **image})
    return rows


def with_first_dates(images: list[dict], before: list[dict]) -> list[dict]:
    dates = {image["id"]: image["cleared_on"] for image in before if image["cleared_on"]}
    return [
        image | {"cleared_on": dates.get(image["id"], image["cleared_on"]) if image["clearance"] else None}
        for image in images
    ]


def replace_files(folder: Path, files: dict[str, object]) -> None:
    for path in folder.glob("*.json"):
        if not files.get(path.stem):
            path.unlink()
    for town, content in files.items():
        if content:
            write(folder / f"{town}.json", content)


def present(folder: Path) -> dict[str, object]:
    return {path.stem: read(path) for path in sorted(folder.glob("*.json"))}


def still_there(folder: Path, gone: set[str]) -> dict[str, list[dict]]:
    return {
        town: [row for row in rows if unquote(row["page_url"]) not in gone] for town, rows in present(folder).items()
    }


def town_images(images: list[dict], before: list[dict], numbers: dict[str, int], town: str) -> list[dict]:
    by_hand = {row["page_url"]: row for row in before if row["page_url"] not in numbers}
    numbers |= {
        image["page_url"]: by_hand.pop(image["page_url"])["id"] for image in images if image["page_url"] in by_hand
    }
    rows = with_first_dates(numbered(images, numbers, town), before)
    return sorted([*by_hand.values(), *rows], key=lambda image: image["id"])


def write_images(folder: Path, towns: dict[str, list[dict]], sources: Sources) -> int:
    before = still_there(folder, sources.gone)
    files = {}
    for town in sorted({*before, *towns}):
        numbers = sources.numbers.get(town, {})
        images = joined([image_of(row, sources) for row in towns.get(town, [])])
        files[town] = town_images(images, before.get(town, []), numbers, town)
        if numbers:
            sources.numbers[town] = numbers
    replace_files(folder, files)
    return sum(len(images) for images in files.values())


def texts_of(story: dict) -> list[dict]:
    return [{"lang": lang, **story[lang], **OWN, "licence_url": None} for lang in ("ja", "en") if story[lang]["about"]]


def kept_by_hand(folder: Path, covered: set[str]) -> dict[str, dict]:
    towns = present(folder)
    return defaultdict(dict) | {
        town: {event: rows for event, rows in events.items() if event not in covered} for town, events in towns.items()
    }


def write_stories(folders: tuple[Path, Path], stories: dict[str, dict], links: Links, covered: set[str]) -> int:
    texts, facts = (kept_by_hand(folder, covered) for folder in folders)
    count = 0
    for name, story in sorted(stories.items()):
        for event in links.events.get(name, []):
            facts[links.towns[name]][str(event)] = story["facts"]
            if rows := texts_of(story):
                texts[links.towns[name]][str(event)] = rows
                count += 1
    for folder, towns in zip(folders, (texts, facts), strict=True):
        replace_files(
            folder, {town: dict(sorted(rows.items(), key=lambda row: int(row[0]))) for town, rows in towns.items()}
        )
    return count


def build(region: Region, today: str, root: Path = ROOT, media: Path = MEDIA) -> dict[str, int]:
    subjects = read(media / "subjects" / f"{region.code}.json")
    gone = taken_down(root)
    reviews = read(media / "reviews" / f"{region.code}.json")
    reviews = [row for row in reviews if unquote(page_address(row["file"])) not in gone]
    stories = {}
    for path in sorted((media / "stories" / region.code).glob("*.json")):
        stories |= read(path)
    numbers_at = media / "numbers" / f"{region.code}.json"
    numbers = read(numbers_at) if numbers_at.exists() else {}
    sources = Sources(read(region.work / "details.json"), numbers, today, gone)
    covered = {str(event) for name in subjects.keys() & stories.keys() for event in subjects[name]["events"]}
    counts = {"images": 0, "stories": 0}
    for tree in TREES:
        if not (root / tree / "catalog" / region.code).exists():
            continue
        known = catalogue(region, root / tree)
        links = links_of(subjects, known, items_of_places(region, known["places"], media))
        out = root / tree / "media"
        counts["images"] += write_images(out / "images" / region.code, chosen(reviews, links), sources)
        counts["stories"] += write_stories(
            (out / "texts" / region.code, out / "facts" / region.code), stories, links, covered
        )
    write(numbers_at, numbers)
    return counts


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    parser.add_argument("today")
    options = parser.parse_args()
    print(json.dumps(build(load_region(options.region), options.today)))


if __name__ == "__main__":
    main()
