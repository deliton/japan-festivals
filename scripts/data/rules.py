from __future__ import annotations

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


def start_of(rule: Rule, year: int) -> date | None:
    if rule.kind == "fixed_date":
        return date(year, rule.month, rule.day)
    if rule.kind == "nth_weekday":
        return nth_weekday(year, rule.month, rule.weekday, rule.nth)
    if rule.kind == "weekend_of_nth_sunday":
        sunday = nth_weekday(year, rule.month, SUNDAY, rule.nth)
        return sunday - SPAN if sunday else None
    if rule.kind == "nearest_sunday":
        return nearest_weekday(date(year, rule.month, rule.day), SUNDAY)
    if rule.kind == "nearest_weekend":
        return nearest_weekday(date(year, rule.month, rule.day), SUNDAY) - SPAN
    if rule.kind == "sports_day":
        holiday = sports_day(year)
        return holiday + timedelta(days=rule.first_offset) if holiday else None
    if rule.kind == "first_horse_day":
        return first_horse_day(year, rule.month)
    if rule.kind == "setsubun":
        return setsubun(year)
    return None


def dates_of(rule: Rule, year: int) -> tuple[date, date] | None:
    start = start_of(rule, year)
    return (start, start + timedelta(days=rule.length - 1)) if start else None


def parse(code: str) -> Rule | None:
    if not code:
        return None
    name, *rest = code.split(":")
    numbers = [int(part) for part in rest]
    if name == "F":
        month, day, length = (*numbers, 1)[:3]
        return Rule("fixed_date", month=month, day=day, length=length)
    if name in ("S", "SAT", "MON"):
        weekday = {"S": SUNDAY, "SAT": SATURDAY, "MON": MONDAY}[name]
        return Rule("nth_weekday", month=numbers[0], nth=numbers[1], weekday=weekday)
    if name == "SATSUN":
        return Rule("nth_weekday", month=numbers[0], nth=numbers[1], weekday=SATURDAY, length=2)
    if name == "W":
        return Rule("weekend_of_nth_sunday", month=numbers[0], nth=numbers[1], length=2)
    if name == "NS":
        return Rule("nearest_sunday", month=numbers[0], day=numbers[1])
    if name == "NW":
        return Rule("nearest_weekend", month=numbers[0], day=numbers[1], length=2)
    if name == "SD":
        first, last = numbers
        return Rule("sports_day", month=10, first_offset=first, length=last - first + 1)
    if name == "UMA":
        return Rule("first_horse_day", month=numbers[0])
    if name == "SETSU":
        return Rule("setsubun", month=2)
    if name == "M":
        return Rule("month_only", month=numbers[0])
    raise ValueError(f"unknown rule {code}")
