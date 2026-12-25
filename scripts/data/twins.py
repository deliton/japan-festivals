import unicodedata
from collections import defaultdict
from itertools import combinations

ONE_PAGE_EACH = ("hyogo-jinjacho", "wikipedia")


def plain(name: str) -> str:
    return "".join(unicodedata.normalize("NFKC", name).split())


def same_place(one: dict, other: dict) -> bool:
    if one["id"] == other["id"]:
        return True
    return one["town_ja"] == other["town_ja"] or None in (one["town_ja"], other["town_ja"])


def told_apart(one: dict, other: dict) -> bool:
    pages = {item["source"]: item["url"] for item in one["sources"] if item["source"] in ONE_PAGE_EACH}
    return any(pages.get(item["source"], item["url"]) != item["url"] for item in other["sources"])


def day_of(event: dict) -> str | None:
    return event["occurrences"][-1]["start"] if event["occurrences"] else None


def twins(catalog: dict) -> list[tuple[int, int]]:
    places = {place["id"]: place for place in catalog["places"]}
    groups = defaultdict(list)
    for event in catalog["events"]:
        place = places[event["place"]]
        if day_of(event):
            groups[place["municipality"], plain(place["name_ja"]), day_of(event)].append(event)
    return [
        (one["id"], other["id"])
        for group in groups.values()
        for one, other in combinations(group, 2)
        if same_place(places[one["place"]], places[other["place"]]) and not told_apart(one, other)
    ]
