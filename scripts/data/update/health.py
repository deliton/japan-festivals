from __future__ import annotations

from collections import Counter, defaultdict
from datetime import date

from update.apply import FOR_GOOD
from update.calendar import next_edition
from update.due import days_ahead, looked_on

NEAR = 14
FRESH = 4
ENOUGH = 0.9
ALARMS = {
    "nothing_read": "Festivals were due and not one page could be read.",
    "left_waiting": "The time was up before every page that was due had been read.",
    "not_fresh": "Too many festivals of the next two weeks have not been looked at lately.",
}


def is_near(event: dict, today: date) -> bool:
    edition = next_edition(event, today)
    return edition is not None and 0 <= days_ahead(edition, today) <= NEAR


def cannot_be_read(items: list[dict]) -> bool:
    return bool(items) and all(item["status"] == "failed" and item["reason"] in FOR_GOOD for item in items)


def is_fresh(event: dict, items: list[dict], looked: dict[str, str], today: date) -> bool:
    if items:
        return any(item["status"] != "failed" for item in items)
    return (today - looked_on(event, next_edition(event, today), looked)).days <= FRESH


def freshness(events: list[dict], given: dict, readable: dict[int, list[str]], today: date) -> dict[str, int]:
    seen = defaultdict(list)
    for item in given["observations"]:
        seen[item["event"]].append(item)
    near = [event for event in events if readable[event["id"]] and is_near(event, today)]
    open_ones = [event for event in near if not cannot_be_read(seen[event["id"]])]
    fresh = [event for event in open_ones if is_fresh(event, seen[event["id"]], given["looked"], today)]
    return {"near": len(open_ones), "fresh": len(fresh), "closed": len(near) - len(open_ones)}


def alarms(given: dict, fresh: dict[str, int]) -> list[str]:
    was_read = any(item["status"] != "failed" for item in given["observations"])
    reasons = {
        "nothing_read": bool(given["observations"]) and not was_read,
        "left_waiting": bool(given["waiting"]),
        "not_fresh": fresh["fresh"] < ENOUGH * fresh["near"],
    }
    return [name for name, true in reasons.items() if true]


def table(title: str, counts: Counter) -> list[str]:
    return [
        f"| {title} | Number |",
        "| --- | ---: |",
        *(f"| {name} | {number} |" for name, number in counts.most_common()),
        "",
    ]


def told(given: dict, fresh: dict[str, int]) -> str:
    observations, reading = given["observations"], given["reading"]
    failed = {item["url"]: item["reason"] for item in observations if item["status"] == "failed"}
    answers = Counter(
        f"{item['status']} {item['reason']}".strip() for item in observations if item["status"] != "failed"
    )
    minutes = max(reading["seconds"] / 60, 1 / 60)
    lines = [
        "## What was read",
        "",
        f"{len({item['event'] for item in observations})} festivals on {reading['pages']} pages of {reading['sites']} "
        f"sites in {minutes:.1f} minutes, {reading['pages'] / minutes:.0f} pages a minute. "
        f"{len(given['waiting'])} festivals wait for the next run.",
        "",
        f"Of {fresh['near']} festivals of the next {NEAR} days with a page that this reader can open, {fresh['fresh']} "
        f"were read in the last {FRESH} days. {fresh['closed']} more have only a page that it cannot open.",
        "",
        *table("Page not read", Counter(failed.values())),
        *table("Answer for one festival on one page", answers),
        *(f"**{ALARMS[name]}**\n" for name in alarms(given, fresh)),
    ]
    return "\n".join(lines)
