from __future__ import annotations

from collections.abc import Set as AbstractSet
from datetime import date, timedelta

from update.calendar import as_date, first_day, next_edition

STEPS = ((14, 3, 1), (60, 12, 5), (120, 40, 20))
FAR_AHEAD = (120, 60)
TOO_LONG = 30


def days_ahead(edition: dict, today: date) -> int:
    return (first_day(edition) - today).days


def wait_of(edition: dict, today: date, is_ranked: bool) -> int:
    ahead = days_ahead(edition, today)
    waits = next((waits for most, *waits in STEPS if ahead <= most), FAR_AHEAD)
    return waits[is_ranked]


def looked_on(event: dict, edition: dict, looked: dict[str, str]) -> date:
    return max(as_date(edition["checked_on"]), as_date(looked.get(str(event["id"]), "0001-01-01")))


def is_due(event: dict, looked: dict[str, str], today: date, ranked: AbstractSet[int] = frozenset()) -> bool:
    edition = next_edition(event, today)
    if edition is None:
        return False
    return today - looked_on(event, edition, looked) >= timedelta(
        days=wait_of(edition, today, event["id"] in ranked)
    )


def is_overdue(event: dict, looked: dict[str, str], today: date) -> bool:
    edition = next_edition(event, today)
    if edition is None or not 0 <= days_ahead(edition, today) <= TOO_LONG:
        return False
    return (today - looked_on(event, edition, looked)).days > TOO_LONG
