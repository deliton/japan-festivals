from __future__ import annotations

from calendar import isleap
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, timedelta

SATURDAY = 5
SUNDAY = 6
MONDAY = 0
SETSUBUN_ON_FEBRUARY_2 = {2021, 2025, 2029, 2033, 2037}
SETSUBUN_YEARS = range(1985, 2041)
SPORTS_DAY_YEARS = set(range(2000, 2100)) - {2020, 2021}
SPAN = timedelta(days=1)


@dataclass(frozen=True)
class Rule:
    kind: str
    month: int | None = None
    day: int | None = None
    nth: int | None = None
    weekday: int | None = None
    length: int = 1
    first_offset: int | None = None


def nth_weekday(year: int, month: int, weekday: int, nth: int) -> date | None:
    if nth == -1:
        following = date(year + month // 12, month % 12 + 1, 1)
        last = following - SPAN
        return last - timedelta(days=(last.weekday() - weekday) % 7)
    first = date(year, month, 1)
    found = first + timedelta(days=(weekday - first.weekday()) % 7 + 7 * (nth - 1))
    return found if found.month == month else None


def nearest_weekday(anchor: date, weekday: int) -> date:
    days = (anchor + timedelta(days=offset) for offset in range(-3, 4))
    return next(day for day in days if day.weekday() == weekday)


def sports_day(year: int) -> date | None:
    return nth_weekday(year, 10, MONDAY, 2) if year in SPORTS_DAY_YEARS else None


def first_horse_day(year: int, month: int) -> date:
    first = date(year, month, 1)
    julian_day = first.toordinal() + 1721425
    branch = (julian_day + 1) % 12
    return first + timedelta(days=(6 - branch) % 12)


def setsubun(year: int) -> date | None:
    if year not in SETSUBUN_YEARS:
        return None
    return date(year, 2, 2 if year in SETSUBUN_ON_FEBRUARY_2 else 3)


def fixed_day(rule: Rule, year: int) -> date | None:
    leap_day_missing = (rule.month, rule.day) == (2, 29) and not isleap(year)
    return None if leap_day_missing else date(year, rule.month, rule.day)


def around_nth_weekday(rule: Rule, year: int) -> date | None:
    found = nth_weekday(year, rule.month, rule.weekday, rule.nth)
    return found + timedelta(days=rule.first_offset or 0) if found else None


def weekend_of_nth_sunday(rule: Rule, year: int) -> date | None:
    sunday = nth_weekday(year, rule.month, SUNDAY, rule.nth)
    return sunday - SPAN if sunday else None


def nearest_sunday(rule: Rule, year: int) -> date:
    weekday = SUNDAY if rule.weekday is None else rule.weekday
    anchor = date(year, rule.month, 1) + timedelta(days=rule.day - 1)
    return nearest_weekday(anchor, weekday) + timedelta(days=rule.first_offset or 0)


def around_sports_day(rule: Rule, year: int) -> date | None:
    holiday = sports_day(year)
    return holiday + timedelta(days=rule.first_offset) if holiday else None


STARTS = {
    "fixed_date": fixed_day,
    "nth_weekday": around_nth_weekday,
    "weekend_of_nth_sunday": weekend_of_nth_sunday,
    "nearest_sunday": nearest_sunday,
    "nearest_weekend": lambda rule, year: nearest_sunday(rule, year) - SPAN,
    "sports_day": around_sports_day,
    "first_horse_day": lambda rule, year: first_horse_day(year, rule.month),
    "setsubun": lambda rule, year: setsubun(year),
}


def start_of(rule: Rule, year: int) -> date | None:
    start = STARTS.get(rule.kind)
    return start(rule, year) if start else None


def dates_of(rule: Rule, year: int) -> tuple[date, date] | None:
    start = start_of(rule, year)
    return (start, start + timedelta(days=rule.length - 1)) if start else None


def fixed_date(month: int, day: int, length: int = 1) -> Rule:
    return Rule("fixed_date", month=month, day=day, length=length)


def weekday_rule(weekday: int, length: int = 1) -> Callable[[int, int], Rule]:
    return lambda month, nth: Rule("nth_weekday", month=month, nth=nth, weekday=weekday, length=length)


def weekday_span(month: int, nth: int, weekday: int, first: int, last: int) -> Rule:
    span = last - first + 1
    return Rule("nth_weekday", month=month, nth=nth, weekday=weekday, first_offset=first or None, length=span)


def nearest_span(month: int, day: int, weekday: int, first: int, last: int) -> Rule:
    span = last - first + 1
    return Rule("nearest_sunday", month=month, day=day, weekday=weekday, first_offset=first or None, length=span)


CODES: dict[str, Callable[..., Rule]] = {
    "F": fixed_date,
    "S": weekday_rule(SUNDAY),
    "SAT": weekday_rule(SATURDAY),
    "MON": weekday_rule(MONDAY),
    "SATSUN": weekday_rule(SATURDAY, length=2),
    "W": lambda month, nth: Rule("weekend_of_nth_sunday", month=month, nth=nth, length=2),
    "WD": weekday_span,
    "NS": lambda month, day: Rule("nearest_sunday", month=month, day=day),
    "NEAR": nearest_span,
    "NW": lambda month, day: Rule("nearest_weekend", month=month, day=day, length=2),
    "SD": lambda first, last: Rule("sports_day", month=10, first_offset=first, length=last - first + 1),
    "UMA": lambda month: Rule("first_horse_day", month=month),
    "SETSU": lambda: Rule("setsubun", month=2),
    "M": lambda month=None: Rule("month_only", month=month),
}


def parse(code: str) -> Rule | None:
    if not code:
        return None
    name, *numbers = code.split(":")
    if name not in CODES:
        raise ValueError(f"unknown rule {code}")
    return CODES[name](*(int(number) for number in numbers if number))
