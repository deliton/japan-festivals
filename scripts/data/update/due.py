from __future__ import annotations

from datetime import date, timedelta

from update.calendar import as_date, first_day, next_edition

NEAR = 14
SOON = 60
MONTH_AHEAD = 90
OFTEN = 6
SOMETIMES = 14
RARELY = 180
TOO_LONG = 30


def wait_of(edition: dict, today: date) -> int:
    ahead = (first_day(edition) - today).days
    if edition["state"] == "confirmed":
        return OFTEN if ahead <= NEAR else RARELY
    if edition["state"] == "month_only":
        return SOMETIMES if ahead <= MONTH_AHEAD else RARELY
    if edition["state"] == "cancelled" or ahead > SOON:
        return RARELY
    return OFTEN if ahead <= NEAR else SOMETIMES


def looked_on(event: dict, edition: dict, looked: dict[str, str]) -> date:
    return max(as_date(edition["checked_on"]), as_date(looked.get(str(event["id"]), "0001-01-01")))


def is_due(event: dict, looked: dict[str, str], today: date) -> bool:
    edition = next_edition(event, today)
    if edition is None:
        return False
    return today - looked_on(event, edition, looked) >= timedelta(days=wait_of(edition, today))


def is_overdue(event: dict, looked: dict[str, str], today: date) -> bool:
    edition = next_edition(event, today)
    if edition is None or not 0 <= (first_day(edition) - today).days <= TOO_LONG:
        return False
    return (today - looked_on(event, edition, looked)).days > TOO_LONG
