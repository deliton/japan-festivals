from __future__ import annotations

from datetime import date, timedelta

import rules

from update.calendar import first_day, last_day, next_edition

HALF_A_YEAR = timedelta(days=183)
WEAK_BASIS = {"registry", "none", "last_known_date"}


def state_of(event: dict, last: dict) -> str:
    shaky = event["basis"] in WEAK_BASIS or event["stability"] == "unstable" or last["state"] == "cancelled"
    return "uncertain" if shaky else "expected"


def edition_of(event: dict, last: dict, year: int) -> dict:
    rule = rules.parse(event["rule"] or "") or rules.Rule("none")
    days = rules.dates_of(rule, year)
    return {
        "year": year,
        "start": days[0].isoformat() if days else None,
        "end": days[1].isoformat() if days else None,
        "month": days[0].month if days else rule.month or last["month"],
        "state": state_of(event, last) if days else "month_only",
        "alternative_start": None,
        "alternative_end": None,
        "checked_on": last["checked_on"],
    }


def was_put_off_to_this_year(event: dict, last: dict) -> bool:
    usual = edition_of(event, last, last["year"])
    return event["every_years"] == 1 and first_day(usual) - last_day(last) > HALF_A_YEAR


def following_edition(event: dict, last: dict, today: date) -> dict:
    year = last["year"] + (0 if was_put_off_to_this_year(event, last) else event["every_years"])
    while True:
        edition = edition_of(event, last, year)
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
