from __future__ import annotations

import json
from pathlib import Path

from compile_study import write
from editions import ROOT, edition

OPEN_TERMS = "CC-BY-4.0"


def open_catalog(catalog: dict, sources: dict) -> dict:
    events = [
        event for event in catalog["events"]
        if event["sources"] and all(sources[item["source"]]["terms"] == OPEN_TERMS for item in event["sources"])
    ]
    held = {event["place"] for event in events}
    places = [
        place | ({"registry": None, "address_ja": None} if place["registry"] else {})
        for place in catalog["places"]
        if place["id"] in held
    ]
    shown = {event["id"] for event in events}
    images = [
        image | {"events": sorted(shown & set(image["events"])), "places": sorted(held & set(image["places"]))}
        for image in catalog["images"]
        if image["clearance"] in ("licence", "own_work")
        and (image["kind"] == "illustration" or shown & set(image["events"]) or held & set(image["places"]))
    ]
    return {"places": places, "events": events, "images": images}


def load(root: Path) -> dict:
    folder = edition("full", root).data / "catalog"
    catalog = {name: json.loads((folder / f"{name}.json").read_text("utf-8")) for name in ("places", "events", "images")}
    return open_catalog(catalog, json.loads((edition("open", root).data / "sources.json").read_text("utf-8")))


def main() -> None:
    catalog = load(ROOT)
    write(catalog, edition("open").data / "catalog")
    print({name: len(rows) for name, rows in catalog.items()})


if __name__ == "__main__":
    main()
