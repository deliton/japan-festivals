from __future__ import annotations

from datetime import date

import rules

from update.calendar import last_day, next_edition

WEAK_BASIS = {"registry", "none", "last_known_date"}


def state_of(event: dict, last: dict) -> str:
    shaky = event["basis"] in WEAK_BASIS or event["stability"] == "unstable" or last["state"] == "cancelled"
    return "uncertain" if shaky else "expected"


def following_edition(event: dict, last: dict, today: date) -> dict:
    year = last["year"] + event["every_years"]
    while True:
        days = rules.dates_of(rules.parse(event["rule"] or "") or rules.Rule("none"), year)
        month = days[0].month if days else last["month"]
        edition = {
            "year": year,
            "start": days[0].isoformat() if days else None,
            "end": days[1].isoformat() if days else None,
            "month": month,
            "state": state_of(event, last) if days else "month_only",
            "alternative_start": None,
            "alternative_end": None,
            "checked_on": last["checked_on"],
        }
        if last_day(edition) >= today:
            return edition
        year += event["every_years"]


def add_following(events: list[dict], today: date) -> list[dict]:
    added = []
    for event in events:
        if not event["occurrences"] or next_edition(event, today):
            continue
        last = max(event["occurrences"], key=last_day)
        edition = following_edition(event, last, today)
        event["occurrences"].append(edition)
        added.append({"event": event["id"], "kind": "next_year", "after": dict(edition)})
    return added
