from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, replace
from datetime import date

from update.dates import FIRST, Found, Span, dates_in, spelled, years_in
from update.names import places_of
from update.notices import is_called_off, mentioned, names_another, without_harmless
from update.text import Line

BELOW = 12
ALONE = {"row", "item", "title"}
BULLET = r"[\s●■◆○◎・【\[<(〇◇□▼\d.]*"
WHEN = re.compile(
    BULLET + r"(?:開催日時?|日時|開催日程|日程|期日|会期|開催期間|実施日時?|とき|日にち)(?=[\s:】\]>)|・、/及と\d令]|$)"
)
ABOUT = re.compile(BULLET + r"(?:(?:開催|実施|イベント)?概要|詳細|基本情報|(?:開催|イベント)情報)[】\]>)]?")
NAMED = re.compile(BULLET + r"(?:名称|行事名|祭り名|祭礼名|イベント名|催事名|催し名|大会名)(?=[\s:】\]>|]|$)")
DATED = re.compile(r"現在|時点|更新|掲載|公開")


@dataclass(frozen=True)
class Reading:
    status: str
    span: Span | None = None
    reason: str = ""
    seen: frozenset[Span] = frozenset()
    digest: str = ""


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


def rest_of_sheet(lines: list[Line], at: int) -> list[Line]:
    rest = lines[at + 1 : at + 1 + BELOW]
    ends = (step for step, line in enumerate(rest) if line.kind == "heading" or NAMED.match(line.text))
    return rest[: next(ends, len(rest))]


def passage(lines: list[Line], at: int) -> list[Line]:
    own = lines[at]
    if own.kind == "heading":
        return [own, *below(lines, at)]
    if NAMED.match(own.text) or (at and NAMED.fullmatch(lines[at - 1].text)):
        return [own, *rest_of_sheet(lines, at)]
    following = lines[at + 1 : at + 2]
    if own.kind not in ALONE and following and following[0].kind == "text" and says_when(following[0].text):
        return [own, *following]
    return [own]


def says_when(text: str) -> bool:
    return bool(WHEN.match(text) or FIRST.match(spelled(text)))


def date_above(lines: list[Line], at: int, on_page: set[int], today: date) -> bool:
    if at == 0 or lines[at].kind in ALONE or lines[at - 1].kind != "text":
        return False
    found = dates_in(lines[at - 1].text, on_page, today)
    return bool(found.spans) or found.unsure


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
        result.add(dates_in(without_harmless(line.text), on_page, today))
    return result


def dates_of(part: list[Line], on_page: set[int], today: date) -> Found:
    own = found_in(part[:1], on_page, today)
    if own.spans or own.unsure:
        return own
    labelled = found_in(when_lines(part), on_page, today)
    everything = found_in(part, on_page, today)
    if len(labelled.spans) == 1 and not labelled.unsure:
        return replace(labelled, others=frozenset(everything.spans))
    return labelled if labelled.spans or labelled.unsure else everything


def called_off(lines: list[Line], blocks: dict[int, list[tuple[int, int]]], year: int, dated: set[Span]) -> bool:
    for at, spots in blocks.items():
        text = lines[at].text
        this_year = years_in(text) == {year} or any(span.start.year == year for span in dated)
        if this_year and not years_in(text) - {year} and is_called_off(text, spots):
            return True
    return False


def dated_reading(found: Found, fitting: list[Span]) -> Reading:
    seen = frozenset(found.spans) | found.others
    if len(fitting) == 1 and not found.unsure:
        return Reading("found", fitting[0], "", seen)
    if fitting:
        return Reading("unclear", None, "several_dates", seen)
    reason = "unproven" if found.unsure else "other_year" if seen else "date"
    return Reading("not_found", None, reason, seen)


def of_year(text: str, year: int) -> bool:
    years = years_in(text)
    return not years or max(years) >= year - 1 or bool(DATED.search(text))


def says_something(text: str, year: int) -> bool:
    return of_year(text, year) and bool(mentioned([text]))


def said_elsewhere(lines: list[Line], blocks: dict[int, list[tuple[int, int]]]) -> list[str]:
    others = [line.text for at, line in enumerate(lines) if line.kind not in {"row", "item"} and at not in blocks]
    in_list = all(lines[at].kind in ALONE for at in blocks)
    return [text for text in others if not (in_list and names_another(text))]


def notices(lines: list[Line], blocks: dict[int, list[tuple[int, int]]], year: int) -> list[str]:
    ours = [lines[at].text for at in blocks]
    return [text for text in [*ours, *said_elsewhere(lines, blocks)] if says_something(text, year)]


def named(lines: list[Line], keys: list[str]) -> dict[int, list[tuple[int, int]]]:
    return {at: spots for at, line in enumerate(lines) if (spots := places_of(keys, line.text))}


def read(lines: list[Line], keys: list[str], year: int, today: date) -> Reading:
    blocks = named(lines, keys)
    if not blocks:
        return Reading("not_found", reason="name")
    on_page, found = years_of(lines), Found()
    parts = [passage(lines, at) for at in blocks]
    for at, part in zip(blocks, parts, strict=True):
        found.add(dates_of(part, on_page, today))
        found.unsure = found.unsure or date_above(lines, at, on_page, today)
    dated = dated_reading(found, [span for span in found.spans if span.start.year == year])
    return with_notices(dated, lines, blocks, year)


def with_notices(dated: Reading, lines: list[Line], blocks: dict[int, list[tuple[int, int]]], year: int) -> Reading:
    said = notices(lines, blocks, year) if dated.reason != "other_year" else []
    texts = [*(lines[at].text for at in blocks), *said]
    digest = hashlib.sha256("\n".join(texts).encode()).hexdigest()[:12]
    if called_off(lines, blocks, year, set(dated.seen)):
        return Reading("cancelled", dated.span, "", dated.seen, digest)
    if said:
        return Reading("unclear", dated.span, mentioned(said), dated.seen, digest)
    return replace(dated, digest=digest)
