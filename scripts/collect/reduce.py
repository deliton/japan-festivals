from __future__ import annotations

import argparse
import re
from collections import Counter
from pathlib import Path

import tree
from editions import ROOT
from hosts import Hosts
from ledger import lasting_name

DATA = ROOT / "data"
STATED = ("shrine", "ward_office")
EDITION = re.compile(r"^\d+(st|nd|rd|th) ")
FROM_DATES = ("past_dates", "last_known_date", "announcement")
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


def is_open(event: dict, hosts: Hosts) -> bool:
    return all(hosts.sources[item["source"]]["use"] == "open" for item in event["sources"])


def weaker(event: dict) -> dict:
    state = "expected" if event["basis"] in STATED else "uncertain"
    years = [row | {"state": state if row["state"] == "expected" else row["state"]} for row in event["occurrences"]]
    return event | {"past": [], "stability": "unchecked", "occurrences": years}


def facts_only(event: dict, sources: list[dict]) -> dict:
    kept = event if len(sources) == len(event["sources"]) else weaker(event)
    names = {"name_ja": lasting_name(event["name_ja"]), "name_en": EDITION.sub("", event.get("name_en") or "") or None}
    return {key: kept.get(key) for key in EVENT} | names | {"highlight_ja": None, "sources": sources}


def may_enter(event: dict, sources: list[dict]) -> bool:
    return bool(sources) and (len(sources) == len(event["sources"]) or event["basis"] not in FROM_DATES)


def spot(place: dict) -> tuple:
    return place["name_ja"], place["kind"], place["address_ja"] or place["id"]


def place_only(place: dict, registered: set[str]) -> dict:
    hidden = {"registry": None, "address_ja": None} if place["address_ja"] in registered else {"registry": None}
    return {key: place.get(key) for key in PLACE} | hidden


def one_place_each(places: list[dict]) -> dict[int, int]:
    first = {spot(place): place["id"] for place in reversed(tree.by_id(places))}
    return {place["id"]: first[spot(place)] for place in places}


def places_of(full: list[dict], known: list[dict], held: set[int]) -> list[dict]:
    registered = {place["address_ja"] for place in full if place["registry"]}
    rows = {place["id"]: place_only(place, registered) for place in full}
    rows |= {place["id"]: place for place in known}
    return tree.by_id([row for number, row in rows.items() if number in held])


def reduce_town(full: dict, known: dict, hosts: Hosts) -> tuple[dict, list[str]]:
    events = {event["id"]: event for event in known["events"] if is_open(event, hosts)}
    same = one_place_each(full["places"])
    left_out = []
    for event in [event for event in full["events"] if event["id"] not in events]:
        sources = allowed(event, hosts)
        if may_enter(event, sources):
            events[event["id"]] = facts_only(event, sources) | {"place": same[event["place"]]}
        else:
            left_out.append(event["name_ja"])
    held = {event["place"] for event in events.values()}
    places = places_of(full["places"], known["places"], held)
    return {"places": places, "events": tree.by_id(list(events.values()))}, left_out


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
