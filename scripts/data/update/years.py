from __future__ import annotations

import re
from datetime import date, timedelta

from update.dates import day_written, years_in
from update.heard import DATED
from update.text import Line

LIVING_MEMORY = 6
LATELY = timedelta(days=120)
STAMPED = 60
UPDATED = re.compile(r"更新|掲載|公開")


def years_in_all(texts: list[str], oldest: int) -> set[int]:
    return {year for text in texts for year in years_in(text) if year >= oldest}


def years_named(lines: list[Line], oldest: int = 0) -> set[int]:
    return years_in_all([line.text for line in lines if line.kind in {"title", "heading"}], oldest)


def updated_on(lines: list[Line]) -> list[str]:
    return [line.text for line in lines if UPDATED.search(line.text[:STAMPED])]


def stamps_of(lines: list[Line]) -> list[str]:
    return updated_on(lines) or [line.text for line in lines if DATED.search(line.text[:STAMPED])]


def years_of(lines: list[Line], oldest: int = 0) -> set[int]:
    return years_named(lines, oldest) | years_in_all(stamps_of(lines), oldest)


def years_surely(lines: list[Line], today: date) -> set[int]:
    lately = [text for text in updated_on(lines) if (day := day_written(text)) and today - LATELY <= day <= today]
    return years_named(lines, today.year - LIVING_MEMORY) | years_in_all(lately, 0)
