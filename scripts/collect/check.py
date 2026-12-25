from __future__ import annotations

import argparse
import json
import re
from collections.abc import Iterator
from datetime import date
from pathlib import Path

import rules
from evidence import as_date
from motifs import MOTIFS

WEEKDAYS = "月火水木金土日"
QUOTED = re.compile(r"(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*[（(]?\s*([月火水木金土日])(?=曜|[）)・、\s祝])")
STATES = ("held", "announced", "cancelled", "not_held")
NEEDED = ("name_ja", "place", "type", "category", "scale", "motif", "dates", "sources")


def weekday_problems(quote: str | None, year: int) -> Iterator[str]:
    for month, day, weekday in QUOTED.findall(quote or ""):
        shown = as_date(f"{year}-{int(month):02}-{int(day):02}")
        if shown is None or WEEKDAYS[shown.weekday()] != weekday:
            yield f"{year}: the quote says {month}/{day} is {weekday}"


def edition_problems(item: dict) -> Iterator[str]:
    start, end = as_date(item.get("start")), as_date(item.get("end"))
    if item.get("state") not in STATES:
        yield f"{item.get('year')}: state is {item.get('state')}"
    if not item.get("url"):
        yield f"{item.get('year')}: no page"
    if start is None:
        yield f"{item.get('year')}: no first day"
        return
    if start.year != item.get("year"):
        yield f"{item.get('year')}: the first day is in {start.year}"
    if end and end < start:
        yield f"{item['year']}: ends before it starts"
    yield from weekday_problems(item.get("quote"), start.year)


def starts_under(event: dict) -> list[date]:
    found = [as_date(item.get("start")) for item in event.get("dates") or []]
    return [start for start in found if start and start.year >= int(event.get("rule_since") or 0)]


def rule_problems(event: dict) -> Iterator[str]:
    try:
        rule = rules.parse(event.get("rule") or "")
    except (TypeError, ValueError):
        yield f"rule {event['rule']} is unknown"
        return
    for start in starts_under(event) if rule else []:
        days = rules.dates_of(rule, start.year)
        if days and not days[0] <= start <= days[1]:
            yield f"rule {event['rule']} gives {days[0]}, the page says {start}"


def event_problems(event: dict) -> Iterator[str]:
    yield from (f"no {key}" for key in NEEDED if key not in event)
    if event.get("motif") not in MOTIFS:
        yield f"motif is {event.get('motif')}"
    if not (event.get("place") or {}).get("name_ja"):
        yield "no place"
    upcoming = event.get("date_2027") or {}
    if upcoming.get("start"):
        yield from edition_problems({"year": 2027, "state": "announced"} | upcoming)
    for item in event.get("dates") or []:
        yield from edition_problems(item)
    yield from rule_problems(event)


def problems_of(found: dict) -> list[str]:
    return [f"{event.get('name_ja')}: {problem}" for event in found["events"] for problem in event_problems(event)]


def main() -> None:
    parser = argparse.ArgumentParser(description="Look for slips in the collected files")
    parser.add_argument("folder", type=Path)
    options = parser.parse_args()
    for path in sorted(options.folder.glob("*.json")):
        found = json.loads(path.read_text("utf-8"))
        problems = problems_of(found)
        print(f"{path.stem}: {len(found['events'])} festivals, {len(found['links'])} pages, {len(problems)} to look at")
        for problem in problems:
            print(f"  {problem}")


if __name__ == "__main__":
    main()
