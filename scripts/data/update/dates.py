from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date

WEEKDAYS = "月火水木金土日"
REIWA = 2018
YEAR = r"(?:(?P<{0}y>\d{{4}})年(?:\(令和[\d元]+年?\))?|令和(?P<{0}r>\d{{1,2}}|元)年(?:\(\d{{4}}年?\))?)?\s*"
WEEKDAY = r"\s*(?:\((?P<{0}w>[月火水木金土日])(?:曜日?)?(?:[・,、 ]?(?:祝日?|休日?|祭日?|振替休日))?\))?"
FIRST = re.compile(YEAR.format("a") + r"(?P<am>\d{1,2})月\s*(?P<ad>\d{1,2})日" + WEEKDAY.format("a"))
REST = re.compile(
    r"\s*(?P<join>~|から|-|–|—|・|、|,|と|及び|および)\s*"
    + YEAR.format("b")
    + r"(?:(?P<bm>\d{1,2})月)?\s*(?P<bd>\d{1,2})日(?!間)"
    + WEEKDAY.format("b")
)
RANGE = {"~", "から", "-", "–", "—"}
AFTER_ANOTHER_DAY = re.compile(r"\s*(?:現在|時点|更新|発表|公開|掲載|締切|締め切り|必着|消印|申込|応募|発売)")
SPARE = re.compile(r"\s*[(:]?\s*(?:予備|に変更|へ変更)")
OPEN_RANGE = re.compile(r"\s*(?:~|から|より)(?!\s*\d{1,2}(?::|時))")
DEADLINE = re.compile(r"\s*(?:(?:\d{1,2}[:時]\d{0,2}分?)\s*)?(?:まで|より前)")
BEFORE_ANOTHER_DAY = re.compile(
    r"(?:更新日?|公開日?|掲載日?|掲載期間|締切日?|締め切り|期限|申込期間|申込|応募|募集|資料提供|発表日?|発売日?|販売(?:期間|開始日?)?|受付期間?|予備日|順延日?)[^\d]{0,12}$"
)
YEARS = re.compile(r"(?P<y>\d{4})年|令和(?P<r>\d{1,2}|元)年")
WITH_SLASHES = re.compile(r"(?<![\d/.])(\d{4})[/.](\d{1,2})[/.](\d{1,2})(?![\d/.])")
SHORT_WITH_WEEKDAY = re.compile(r"(?<![\d/])(\d{1,2})/(\d{1,2})(?=\s*\([月火水木金土日][)曜・祝])")
STRAY_DAY = re.compile(
    r"(?<!\d)\d{1,2}日(?![間目前後])|(?<!\d)\d{1,2}\s*\([月火水木金土日](?:曜日?)?\)|(?<!\d)\d{1,2}/\d{1,2}(?!\d)"
)
LONGEST_LINE = 2000


@dataclass(frozen=True, order=True)
class Span:
    start: date
    end: date


@dataclass
class Found:
    spans: set[Span] = field(default_factory=set)
    unsure: bool = False
    loose: set[int] = field(default_factory=set)
    others: frozenset[Span] = frozenset()

    def add(self, other: Found) -> None:
        self.spans |= other.spans
        self.unsure = self.unsure or other.unsure
        self.loose |= other.loose
        self.others |= other.others

    def doubt(self, years: set[int]) -> None:
        self.unsure = True
        self.loose |= years


def spelled(line: str) -> str:
    return SHORT_WITH_WEEKDAY.sub(r"\1月\2日", WITH_SLASHES.sub(r"\1年\2月\3日", line))


def year_of(western: str | None, reiwa: str | None) -> int | None:
    if western:
        return int(western)
    if reiwa:
        return REIWA + (1 if reiwa == "元" else int(reiwa))
    return None


def years_in(text: str) -> set[int]:
    return {year for match in YEARS.finditer(spelled(text)) if (year := year_of(match["y"], match["r"]))}


def day(year: int, month: str, number: str, weekday: str | None) -> date | None:
    try:
        found = date(year, int(month), int(number))
    except ValueError:
        return None
    return found if weekday is None or WEEKDAYS[found.weekday()] == weekday else None


def weekday_year(found: re.Match, today: date) -> int | None:
    near = range(today.year - 1, today.year + 2)
    fitting = [year for year in near if day(year, found["am"], found["ad"], found["aw"])]
    return fitting[0] if found["aw"] and len(fitting) == 1 else None


def proven_year(found: re.Match, on_page: set[int], today: date) -> int | None:
    written = year_of(found["ay"], found["ar"])
    if written or not on_page:
        return written
    newest, meant = max(on_page), weekday_year(found, today)
    return meant if meant == newest or (newest == today.year and meant == newest + 1) else None


def last_day(start: date, steps: list[re.Match]) -> date | None:
    reached = start
    for step in steps:
        month = step["bm"] or str(reached.month)
        year = year_of(step["by"], step["br"]) or reached.year + (int(month) < reached.month)
        following = day(year, month, step["bd"], step["bw"])
        if not following or following <= reached:
            return None
        if step["join"] not in RANGE and (following - reached).days > 1:
            return None
        reached = following
    return reached


def span_of(year: int, found: re.Match, steps: list[re.Match]) -> Span | None:
    start = day(year, found["am"], found["ad"], found["aw"])
    end = last_day(start, steps) if start else None
    return Span(start, end) if start and end else None


def steps_after(line: str, at: int) -> tuple[list[re.Match], int]:
    steps: list[re.Match] = []
    while more := REST.match(line, at):
        steps.append(more)
        at = more.end()
    return steps, at


def is_another_day(line: str, start: int, end: int, alone: bool) -> bool:
    if AFTER_ANOTHER_DAY.match(line, end) or BEFORE_ANOTHER_DAY.search(line[max(0, start - 30) : start]):
        return True
    return alone and bool(DEADLINE.match(line, end))


def is_cut_off(line: str, end: int, alone: bool) -> bool:
    return bool(SPARE.match(line, end)) or (alone and bool(OPEN_RANGE.match(line, end)))


def dates_in(text: str, on_page: set[int], today: date) -> Found:
    line, at, rest, result = spelled(text[:LONGEST_LINE]), 0, [], Found()
    while found := FIRST.search(line, at):
        rest.append(line[at : found.start()])
        steps, at = steps_after(line, found.end())
        if is_another_day(line, found.start(), at, not steps):
            continue
        year = proven_year(found, on_page, today)
        span = span_of(year, found, steps) if year else None
        if span and not is_cut_off(line, at, not steps):
            result.spans.add(span)
        else:
            result.doubt({year} if year else set())
    rest.append(line[at:])
    if STRAY_DAY.search(" ".join(rest)):
        result.doubt({span.start.year for span in result.spans})
    return result
