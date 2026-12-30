from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, replace
from datetime import date, timedelta
from itertools import chain, takewhile

from update.dates import FIRST, Found, Span, dates_in, spelled, years_in
from update.heard import ALONE, Spots, notices, strongest, without_others_paused
from update.layout import STAMP, date_over, side_of_dates
from update.names import Around, is_common, is_same_title, is_title, places_of
from update.notices import is_called_off, without_harmless
from update.text import Line
from update.years import LIVING_MEMORY, years_of, years_surely

BELOW = 12
LONGEST = timedelta(days=200)
BULLET = r"[\s●■◆○◎・【\[<(〇◇□▼\d.]*"
WHEN = re.compile(
    BULLET
    + r"(?:開催日時?|日\s?時|開催日程|日程|期日|会期|(?:開催|実施|点灯|点灯期)?期間|開催時期|実施日時?|祭典日時?|例祭日"
    r"|打ち?上げ日時?|月日|と\s?き|日にち)(?=[\s:】\]>)|・、/及と\d令]|$)"
)
ABOUT = re.compile(BULLET + r"(?:(?:開催|実施|イベント)?概要|詳細|基本情報|(?:開催|イベント)情報)[】\]>)]?")
NAMED = re.compile(BULLET + r"(?:名称|行事名|祭り名|祭礼名|イベント名|催事名|催し名|大会名)(?=[\s:】\]>|]|$)")
OF_THE_FESTIVAL = re.compile(BULLET + r"開催(?:日時?|期間)")
ELSEWHERE = re.compile(
    r"関連|おすすめ|オススメ|その他|周辺|(?:ほか|他)の|新着|近く|ピックアップ|ランキング|最近|一覧|前回|昨年"
)


@dataclass(frozen=True)
class Reading:
    status: str
    span: Span | None = None
    reason: str = ""
    seen: frozenset[Span] = frozenset()
    digest: str = ""
    is_only: bool = False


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


def goes_on(line: Line) -> bool:
    return line.kind == "row" and line.level > 0


def rest_of_sheet(lines: list[Line], at: int) -> list[Line]:
    rest = lines[at + 1 : at + 1 + BELOW]
    ends = (step for step, line in enumerate(rest) if line.kind == "heading" or NAMED.match(line.text))
    return rest[: next(ends, len(rest))]


def rest_of_row(lines: list[Line], at: int, spots: list[tuple[int, int]]) -> list[Line]:
    column = lines[at].level + lines[at].text[: spots[0][0]].count(" | ")
    return list(takewhile(lambda line: line.kind == "row" and line.level > column, lines[at + 1 :]))


def passage(lines: list[Line], at: int, spots: list[tuple[int, int]]) -> list[Line]:
    own = lines[at]
    if own.kind == "heading":
        return [own, *below(lines, at)]
    if NAMED.match(own.text) or (at and NAMED.fullmatch(lines[at - 1].text)):
        return [own, *rest_of_sheet(lines, at)]
    if own.kind == "row":
        return [own, *rest_of_row(lines, at, spots)]
    following = lines[at + 1 : at + 2]
    if own.kind not in ALONE and following and following[0].kind == "text" and says_when(following[0].text):
        return [own, *following]
    return [own]


def says_when(text: str) -> bool:
    return bool(WHEN.match(text) or (FIRST.match(spelled(text)) and not STAMP.fullmatch(text)))


def date_above(lines: list[Line], at: int, on_page: set[int], today: date) -> bool:
    if at == 0 or lines[at].kind in ALONE or lines[at - 1].kind != "text":
        return False
    found = dates_in(lines[at - 1].text, on_page, today)
    return bool(found.spans) or found.is_unsure


def is_label(line: Line) -> bool:
    label = WHEN.match(line.text)
    return bool(label) and (line.kind == "heading" or not line.text[label.end() :].strip(" :】]>)"))


def with_labels(part: list[Line]) -> list[tuple[str, Line]]:
    labelled = []
    for line, before in zip(part, [None, *part], strict=False):
        if WHEN.match(line.text):
            labelled.append((line.text, line))
        elif before and is_label(before):
            labelled.append((before.text, line))
    return labelled


def when_lines(part: list[Line]) -> list[Line]:
    return [line for _, line in with_labels(part)]


def found_in(lines: list[Line], on_page: set[int], today: date) -> Found:
    result = Found()
    for line in lines:
        result.add(dates_in(without_harmless(line.text), on_page, today))
    return result


def dates_of(part: list[Line], on_page: set[int], today: date) -> Found:
    is_one_row = part[0].kind == "row" and all(goes_on(line) for line in part[1:])
    own = found_in(part if is_one_row else part[:1], on_page, today)
    if own.spans or own.is_unsure:
        return own
    labelled = found_in(when_lines(part), on_page, today)
    everything = found_in(part, on_page, today)
    if len(labelled.spans) == 1 and not labelled.is_unsure:
        return replace(labelled, others=frozenset(everything.spans))
    return labelled if labelled.spans or labelled.is_unsure else everything


def called_off(lines: list[Line], blocks: dict[int, list[tuple[int, int]]], year: int, dated: set[Span]) -> bool:
    for at, spots in blocks.items():
        text = lines[at].text
        this_year = years_in(text) == {year} or any(span.start.year == year for span in dated)
        if this_year and not years_in(text) - {year} and is_called_off(text, spots):
            return True
    return False


def why_nothing(found: Found, dated: bool) -> str:
    if found.is_unsure and not found.loose:
        return "unproven"
    return "other_year" if dated or found.loose else "date"


def goes_on_later(ours: Span, spans: set[Span]) -> bool:
    return any(ours.start < span.start < ours.start + LONGEST for span in spans)


def dated_reading(found: Found, year: int) -> Reading:
    fitting = [span for span in found.spans if span.start.year == year]
    seen = frozenset(found.spans) | found.others
    if len(fitting) == 1 and not found.is_unsure and not goes_on_later(fitting[0], found.spans):
        return Reading("found", fitting[0], "above" if found.is_above else "", seen)
    if fitting or year in found.loose:
        return Reading("unclear", None, "several_dates", seen)
    return Reading("not_found", None, why_nothing(found, bool(seen)), seen)


def named(lines: list[Line], keys: list[str] | tuple[str, ...]) -> Spots:
    return {at: spots for at, line in enumerate(lines) if (spots := places_of(list(keys), line.text))}


def is_top(line: Line) -> bool:
    return line.kind == "title" or (line.kind == "heading" and line.level == 1)


def on_top(lines: list[Line], around: Around) -> Spots:
    tops = {at: line.text for at, line in enumerate(lines) if is_top(line)}
    return {at: [(0, len(text))] for at, text in tops.items() if is_title(around.title, text)}


def named_around(lines: list[Line], around: Around | None) -> Spots:
    if not around or not around.own:
        return {}
    if tops := on_top(lines, around):
        return tops
    is_vague = all(is_common(word) for word in around.own)
    where = [line for line in lines if is_top(line)] if is_vague else lines
    return named(lines, around.own) if named(where, [around.place]) else {}


def has_our_name(lines: list[Line], keys: list[str], around: Around | None) -> bool:
    if named(lines, keys):
        return True
    return bool(around) and any(is_top(line) and is_same_title(around.title, line.text) for line in lines)


def main_labels(lines: list[Line], start: int) -> list[tuple[str, Line]]:
    ends = (
        at for at, line in enumerate(lines) if at > start and line.kind == "heading" and ELSEWHERE.search(line.text)
    )
    return with_labels(lines[start : next(ends, None)])


def surest(labels: list[tuple[str, Line]]) -> list[tuple[str, Line]]:
    return [pair for pair in labels if OF_THE_FESTIVAL.match(pair[0])]


def on_the_page(lines: list[Line], start: int, today: date, year: int) -> Found:
    labels, on_page = main_labels(lines, start), years_of(lines, today.year - LIVING_MEMORY)
    everywhere = with_labels(lines)
    for chosen in (surest(labels), labels, surest(everywhere)):
        found = found_in([line for _, line in chosen], on_page, today)
        if len({span for span in found.spans if span.start.year == year}) == 1 and not found.is_unsure:
            return found
    return Found()


def in_parts(lines: list[Line], blocks: Spots, parts: list[list[Line]], today: date) -> Found:
    on_page, found = years_of(lines, today.year - LIVING_MEMORY), Found()
    for at, part in zip(blocks, parts, strict=True):
        is_heading = lines[at].kind == "heading"
        side = side_of_dates(lines, at) if is_heading else "below"
        own = dates_of([part[0], *date_over(lines, at)] if side == "above" else part, on_page, today)
        if not side or (not is_heading and date_above(lines, at, on_page, today)):
            found.doubt({span.start.year for span in own.spans})
        if side:
            found.add(own)
        found.is_above = found.is_above or side == "above"
    return found


def dates_beside(lines: list[Line], blocks: Spots, parts: list[list[Line]], today: date, year: int) -> Found:
    beside = in_parts(lines, blocks, parts, today)
    if not any(is_top(lines[at]) for at in blocks):
        return beside
    start = next((at for at in blocks if lines[at].kind == "heading"), 0)
    labelled = on_the_page(lines, start, today, year)
    return replace(labelled, others=beside.others | beside.spans) if labelled.spans else beside


def is_only_date(span: Span, scope: list[Line], own: list[Line], on_page: set[int], today: date) -> bool:
    found = found_in(scope, on_page, today)
    others = {
        other for other in found.spans if other.end >= today and not span.start <= other.start <= other.end <= span.end
    }
    return (
        span in found.spans
        and not others
        and not replace(found, spans={span}, unsure=False).is_unsure
        and not found_in(own, on_page, today).unsure
    )


def with_only(dated: Reading, lines: list[Line], own: list[Line], is_page: bool, today: date) -> Reading:
    if dated.status != "found" or dated.reason == "above":
        return dated
    on_page = years_surely(lines, today)
    return replace(dated, is_only=is_only_date(dated.span, lines if is_page else own, own, on_page, today))


def read(lines: list[Line], keys: list[str], year: int, today: date, around: Around | None = None) -> Reading:
    blocks = named(lines, keys) or named_around(lines, around)
    if not blocks:
        return Reading("not_found", reason="name")
    parts = [passage(lines, at, spots) for at, spots in blocks.items()]
    is_page = any(is_top(lines[at]) for at in blocks)
    found = dates_beside(lines, blocks, parts, today, year)
    dated, texts = dated_reading(found, year), [lines[at].text for at in blocks]
    facts = [*texts, *sorted(map(str, [*dated.seen, *found.loose, found.is_unsure]))]
    own = list(chain.from_iterable(parts))
    heard = notices(without_others_paused(lines, keys, blocks), blocks, own, year, is_page)
    if is_long_gone(dated, year):
        heard = [line for line in heard if years_in(line.text)]
    if has_our_name(lines, keys, around):
        dated = with_only(dated, lines, own, is_page, today)
    is_off = called_off(lines, blocks, year, set(dated.seen))
    return with_notices(dated, heard, strongest(heard, own, is_page, keys), is_off, facts)


def is_long_gone(dated: Reading, year: int) -> bool:
    return bool(dated.seen) and max(span.end.year for span in dated.seen) < year - 1


def with_notices(dated: Reading, heard: list[Line], word: str, is_off: bool, facts: list[str]) -> Reading:
    digest = hashlib.sha256("\n".join([*facts, *(line.text for line in heard)]).encode()).hexdigest()[:12]
    if is_off:
        return Reading("cancelled", dated.span, "", dated.seen, digest=digest)
    if heard:
        return Reading("unclear", dated.span, word, dated.seen, digest=digest)
    return replace(dated, digest=digest)
