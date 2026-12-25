from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date

from update.dates import Found, Span, dates_in, years_in
from update.names import places_of
from update.notices import is_called_off, mentioned
from update.text import Line

BELOW = 12
ALONE = {"row", "item", "title"}
BULLET = r"[\s●■◆○◎・【\[<(〇◇□▼\d.]*"
WHEN = re.compile(
    BULLET + r"(?:開催日時?|日時|開催日程|日程|期日|会期|開催期間|実施日時?|とき|日にち)(?=[\s:】\]>)|\d令]|$)"
)
ABOUT = re.compile(BULLET + r"(?:(?:開催|実施|イベント)?概要|詳細|基本情報|(?:開催|イベント)情報)[】\]>)]?")
DATED = re.compile(r"現在|時点|更新|掲載|公開")


@dataclass(frozen=True)
class Reading:
    status: str
    span: Span | None = None
    reason: str = ""
    seen: frozenset[Span] = frozenset()


def years_of(lines: list[Line]) -> set[int]:
    named = [line.text for line in lines if line.kind in {"title", "heading"} or DATED.search(line.text[:60])]
    return {year for text in named for year in years_in(text)}


def below(lines: list[Line], at: int) -> list[Line]:
    own, part, skipping = lines[at], [], False
    for line in lines[at + 1 : at + 1 + BELOW]:
        if line.kind == "heading":
            if line.level <= own.level:
                break
            skipping = not (WHEN.match(line.text) or ABOUT.fullmatch(line.text))
        if not skipping:
            part.append(line)
    return part


def passage(lines: list[Line], at: int) -> list[Line]:
    own = lines[at]
    if own.kind == "heading":
        return [own, *below(lines, at)]
    following = lines[at + 1 : at + 2]
    if own.kind not in ALONE and following and WHEN.match(following[0].text):
        return [own, *following]
    return [own]


def when_lines(part: list[Line]) -> list[Line]:
    labelled = []
    for line, before in zip(part, [None, *part], strict=False):
        after_label = before and before.kind == "heading" and WHEN.match(before.text)
        if WHEN.match(line.text) or after_label:
            labelled.append(line)
    return labelled


def found_in(lines: list[Line], on_page: set[int], today: date) -> Found:
    result = Found()
    for line in lines:
        result.add(dates_in(line.text, on_page, today))
    return result


def dates_of(part: list[Line], on_page: set[int], today: date) -> Found:
    own = found_in(part[:1], on_page, today)
    if own.spans or own.unsure:
        return own
    labelled = found_in(when_lines(part), on_page, today)
    return labelled if labelled.spans or labelled.unsure else found_in(part, on_page, today)


def called_off(lines: list[Line], blocks: dict[int, list[tuple[int, int]]], year: int, dated: set[Span]) -> bool:
    for at, spots in blocks.items():
        text = lines[at].text
        this_year = years_in(text) == {year} or any(span.start.year == year for span in dated)
        if this_year and not years_in(text) - {year} and is_called_off(text, spots):
            return True
    return False


def dated_reading(found: Found, fitting: list[Span]) -> Reading:
    seen = frozenset(found.spans)
    if len(fitting) == 1 and not found.unsure:
        return Reading("found", fitting[0], "", seen)
    if fitting:
        return Reading("unclear", None, "several_dates", seen)
    reason = "unproven" if found.unsure else "other_year" if seen else "date"
    return Reading("not_found", None, reason, seen)


def notice_of(parts: list[list[Line]], year: int) -> str:
    texts = [line.text for part in parts for line in part]
    years = {named for text in texts if not DATED.search(text) for named in years_in(text)}
    return mentioned(texts) if not years or year in years else ""


def named(lines: list[Line], keys: list[str]) -> dict[int, list[tuple[int, int]]]:
    return {at: spots for at, line in enumerate(lines) if (spots := places_of(keys, line.text))}


def read(lines: list[Line], keys: list[str], year: int, today: date) -> Reading:
    blocks = named(lines, keys)
    if not blocks:
        return Reading("not_found", reason="name")
    on_page, found = years_of(lines), Found()
    parts = [passage(lines, at) for at in blocks]
    for part in parts:
        found.add(dates_of(part, on_page, today))
    dated = dated_reading(found, [span for span in found.spans if span.start.year == year])
    if called_off(lines, blocks, year, found.spans):
        return Reading("cancelled", dated.span, "", dated.seen)
    notice = "" if dated.reason == "other_year" else notice_of(parts, year)
    return Reading("unclear", dated.span, notice, dated.seen) if notice else dated
