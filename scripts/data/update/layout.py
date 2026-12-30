from __future__ import annotations

import re
from itertools import pairwise

from update.dates import BEFORE_ANOTHER_DAY, FIRST, spelled
from update.text import Line

CLOSE_BY = 9
STAMP = re.compile(r"\s*\d{4}\s?[./-]\s?\d{1,2}\s?[./-]\s?\d{1,2}\s*")


def starts_with_a_date(line: Line) -> bool:
    if line.kind not in {"text", "item"} or STAMP.fullmatch(line.text):
        return False
    text = spelled(line.text)
    found = FIRST.search(text)
    return bool(found) and found.start() <= CLOSE_BY and not BEFORE_ANOTHER_DAY.search(text[: found.start()])


def headings_like(lines: list[Line], at: int) -> list[int]:
    return [other for other, line in enumerate(lines) if (line.kind, line.level) == ("heading", lines[at].level)]


def dated_between(lines: list[Line], start: int, end: int) -> list[int]:
    return [at for at in range(max(start, 0), min(end, len(lines))) if starts_with_a_date(lines[at])]


def side_of_dates(lines: list[Line], at: int) -> str:
    heads = headings_like(lines, at)
    if len(heads) < 2:
        return "" if dated_between(lines, at - 1, at) else "below"
    before = dated_between(lines, heads[0] - CLOSE_BY, heads[0])
    after = dated_between(lines, heads[-1] + 1, heads[-1] + 1 + CLOSE_BY)
    between = sum(bool(dated_between(lines, one + 1, other)) for one, other in pairwise(heads))
    if not between or (after and not before):
        return "below"
    return "above" if before and not after else ""


def date_over(lines: list[Line], at: int) -> list[Line]:
    start = max((other for other in headings_like(lines, at) if other < at), default=at - CLOSE_BY)
    return [lines[near] for near in dated_between(lines, start + 1, at)[-1:]]
