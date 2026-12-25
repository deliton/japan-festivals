from __future__ import annotations

import argparse
from collections import Counter
from pathlib import Path

import tree
from editions import ROOT
from hosts import Hosts

DATA = ROOT / "data"
EVENT = [
    "id",
    "place",
    "name_ja",
    "name_reading",
    "name_en",
    "title_ja",
    "title_en",
    "highlight_ja",
    "type",
    "has_fireworks",
    "category",
    "scale",
    "motif",
    "rule",
    "every_years",
    "basis",
    "stability",
    "occurrences",
    "past",
    "sources",
]
PLACE = [
    "id",
    "registry",
    "name_ja",
    "name_reading",
    "name_en",
    "kind",
    "municipality",
    "address_ja",
    "town_ja",
    "town_en",
    "lat",
    "lon",
    "precision",
    "position_source",
    "wikidata",
]


def allowed(event: dict, hosts: Hosts) -> list[dict]:
    return [item for item in event["sources"] if hosts.source_of(item["url"]) == item["source"]]


def facts_only(event: dict, sources: list[dict]) -> dict:
    return {key: event.get(key) for key in EVENT} | {"highlight_ja": None, "sources": sources}


def place_only(place: dict) -> dict:
    hidden = {"registry": None, "address_ja": None} if place["registry"] else {}
    return {key: place.get(key) for key in PLACE} | hidden


def reduce_town(full: dict, known: dict, hosts: Hosts) -> tuple[dict, list[str]]:
    events = {event["id"]: event for event in known["events"]}
    left_out = []
    for event in full["events"]:
        sources = allowed(event, hosts)
        if sources:
            events.setdefault(event["id"], facts_only(event, sources))
        elif event["id"] not in events:
            left_out.append(event["name_ja"])
    held = {event["place"] for event in events.values()}
    places = {place["id"]: place_only(place) for place in full["places"] if place["id"] in held}
    places |= {place["id"]: place for place in known["places"]}
    return {"places": tree.by_id(list(places.values())), "events": tree.by_id(list(events.values()))}, left_out


def main() -> None:
    parser = argparse.ArgumentParser(description="Bring name, date and place of the private catalogue here")
    parser.add_argument("prefecture")
    parser.add_argument("private", type=Path, help="data folder of the private edition")
    options = parser.parse_args()
    hosts = Hosts.load(tree.read_json(DATA / "sources.json"))
    states: Counter = Counter()
    for path in sorted((options.private / "catalog" / options.prefecture).glob("*.json")):
        target = tree.town_file(DATA, "catalog", path.stem)
        known = tree.read_json(target, {"places": [], "events": []})
        town, left_out = reduce_town(tree.read_json(path), known, hosts)
        tree.write_json(target, town)
        states.update(event["occurrences"][-1]["state"] for event in town["events"])
        print(f"{path.stem}: {len(town['events'])} festivals, left out: {', '.join(left_out) or 'none'}")
    print(dict(states))


if __name__ == "__main__":
    main()
