from __future__ import annotations

import argparse
from collections import Counter
from pathlib import Path

import tree
from editions import ROOT
from festival import Setting
from hosts import Hosts
from ledger import Ledger
from positions import Positions, Town
from town import Compiled, compile_town

DATA = ROOT / "data"


def with_newer(known: dict | None, fresh: dict) -> dict:
    looked = fresh["occurrences"][-1]["checked_on"]
    later = {row["year"]: row for row in (known or fresh)["occurrences"] if row["checked_on"] > looked}
    if not later:
        return fresh
    others = [row for row in fresh["occurrences"] if row["year"] not in later]
    rows = [row for row in (known or fresh)["occurrences"] if row["year"] in later]
    return fresh | {"occurrences": sorted([*others, *rows], key=lambda row: (row["year"], row["start"] or ""))}


def write_town(code: str, done: Compiled, research: Path) -> None:
    before = tree.read_json(tree.town_file(DATA, "catalog", code), {"places": [], "events": []})
    known = {event["id"]: event for event in before["events"]}
    events = [with_newer(known.get(event["id"]), event) for event in done.events]
    tables = {"places": tree.by_id(list(done.places.values())), "events": tree.by_id(events)}
    tree.write_json(tree.town_file(DATA, "catalog", code), tables)
    tree.write_json(tree.town_file(DATA, "links", code), done.links)
    tree.write_json(research / "notes" / f"{code}.json", done.notes)


def mark_surveyed(days: dict[str, str]) -> None:
    path = DATA / "municipalities.json"
    rows = [row | {"surveyed_on": days.get(row["code"], row["surveyed_on"])} for row in tree.read_json(path)]
    tree.write_json(path, rows)


def report(totals: dict[str, Counter]) -> None:
    for name, counter in totals.items():
        print(f"{name}: " + ", ".join(f"{key} {count}" for key, count in counter.most_common()))


def count(totals: dict[str, Counter], done: Compiled, sources: dict[str, dict]) -> None:
    used = {place["id"]: place for place in done.places.values()}
    totals["next year"].update(event["occurrences"][-1]["state"] for event in done.events)
    totals["position of the place"].update(used[event["place"]]["precision"] for event in done.events)
    totals["festivals"].update({"published": len(done.events), "kept private": sum(done.held.values())})
    totals["private because"].update(done.held)
    totals["site not listed"].update(done.unlisted)
    for event in done.events:
        uses = {sources[item["source"]]["use"] for item in event["sources"]}
        totals["sources"][" and ".join(sorted(uses))] += 1


def run(prefecture: str, research: Path, only: set[str]) -> None:
    sources = tree.read_json(DATA / "sources.json")
    positions = Positions(DATA / "geo" / prefecture)
    names = {row["city_code"]: name for name, row in positions.geocoder.cities.items()}
    prefectures = {row["code"]: row["prefecture_ja"] for row in tree.read_json(DATA / "municipalities.json")}
    ledger = Ledger(research / "ledger.json")
    groups = ("festivals", "next year", "sources", "position of the place", "private because", "site not listed")
    totals: dict[str, Counter] = {name: Counter() for name in groups}
    days = {}
    for path in sorted((research / "found").glob("*.json")):
        found, code = tree.read_json(path), path.stem
        if only and code not in only:
            continue
        setting = Setting(Hosts.load(sources), tree.read_json(DATA / "titles_en.json"), found["checked_on"])
        town = Town(code, names[code], prefectures[code])
        seed = tree.read_json(research / "seed" / path.name)
        done = compile_town(found, seed, town, (ledger, positions, setting))
        ledger.save()
        tree.write_json(path, found)
        write_town(code, done, research)
        count(totals, done, sources)
        days[code] = found["checked_on"]
    mark_surveyed(days)
    report(totals)


def main() -> None:
    parser = argparse.ArgumentParser(description="Turn what was collected into the public catalogue")
    parser.add_argument("prefecture")
    parser.add_argument("research", type=Path, help="folder with found/, seed/ and ledger.json")
    parser.add_argument("--only", nargs="*", default=[], help="municipality codes")
    options = parser.parse_args()
    run(options.prefecture, options.research, set(options.only))


if __name__ == "__main__":
    main()
