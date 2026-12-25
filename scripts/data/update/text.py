from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from html.parser import HTMLParser

HIDDEN = {"script", "style", "noscript", "template", "svg"}
HEADINGS = {f"h{number}": number for number in range(1, 7)}
BLOCKS = {
    "address",
    "article",
    "aside",
    "blockquote",
    "body",
    "br",
    "caption",
    "dd",
    "div",
    "dl",
    "dt",
    "figcaption",
    "figure",
    "footer",
    "form",
    "header",
    "hr",
    "main",
    "nav",
    "ol",
    "p",
    "section",
    "ul",
}
CELLS = {"td", "th"}
MOST_SPAN = 60


@dataclass(frozen=True)
class Line:
    text: str
    kind: str = "text"
    level: int = 0


@dataclass
class Cell:
    rows: int = 1
    columns: int = 1
    parts: list[str] = field(default_factory=list)

    @property
    def text(self) -> str:
        return clean("".join(self.parts))


def empty_before(texts: list[str]) -> int:
    return next((at for at, text in enumerate(texts) if text), 0)


@dataclass
class Table:
    cells: list[Cell] = field(default_factory=list)
    above: dict[int, tuple[int, str]] = field(default_factory=dict)

    def end_row(self) -> tuple[str, int]:
        texts, below, column = [], {}, 0
        while self.cells or column in self.above:
            if column in self.above:
                rows, text = self.above[column]
                width = 1
            else:
                cell = self.cells.pop(0)
                rows, text, width = cell.rows, cell.text, cell.columns
            if rows > 1:
                below |= {column + step: (rows - 1, "" if step else text) for step in range(width)}
            texts.append(text)
            column += width
        self.above = below
        return " | ".join(text for text in texts if text), empty_before(texts)


def plain(text: str) -> str:
    return unicodedata.normalize("NFKC", text).replace("\u301c", "~")


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", plain(text)).strip()


def span_of(attrs: list[tuple[str, str | None]], name: str) -> int:
    given = dict(attrs).get(name) or "1"
    return min(max(int(given), 1), MOST_SPAN) if given.isascii() and given.isdigit() else 1


class Reader(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lines: list[Line] = []
        self.tables: list[Table] = []
        self.parts: list[str] = []
        self.mark = Line("")
        self.hidden = 0

    def flush(self, mark: Line | None = None) -> None:
        text = clean("".join(self.parts))
        if text:
            self.lines.append(Line(text, self.mark.kind, self.mark.level))
        self.parts = []
        self.mark = mark or Line("")

    def in_cell(self) -> Cell | None:
        return self.tables[-1].cells[-1] if self.tables and self.tables[-1].cells else None

    def break_line(self, mark: Line | None = None) -> None:
        cell = self.in_cell()
        if cell:
            cell.parts.append(" ")
        elif mark or self.mark.kind != "item":
            self.flush(mark)
        else:
            self.parts.append(" ")

    def handle_starttag(self, tag, attrs):
        if tag in HIDDEN:
            self.hidden += 1
        elif tag == "table":
            self.break_line()
            self.tables.append(Table())
        elif tag == "tr":
            self.end_row()
        elif tag in CELLS and self.tables:
            self.tables[-1].cells.append(Cell(span_of(attrs, "rowspan"), span_of(attrs, "colspan")))
        elif tag == "li":
            self.break_line(Line("", "item"))
        elif tag == "title":
            self.break_line(Line("", "title"))
        elif tag in HEADINGS:
            self.break_line(Line("", "heading", HEADINGS[tag]))
        elif tag in BLOCKS:
            self.break_line()

    def handle_endtag(self, tag):
        if tag in HIDDEN:
            self.hidden = max(0, self.hidden - 1)
        elif tag == "tr":
            self.end_row()
        elif tag == "table" and self.tables:
            self.end_row()
            self.tables.pop()
        elif tag in {"li", "ul", "ol", "title", *HEADINGS}:
            self.end_marked()
        elif tag in BLOCKS:
            self.break_line()

    def end_marked(self) -> None:
        if self.in_cell():
            self.break_line()
        else:
            self.flush()

    def end_row(self) -> None:
        if not self.tables or not self.tables[-1].cells:
            return
        text, empty = self.tables[-1].end_row()
        cell = self.outer_cell()
        if cell:
            cell.parts.append(f" {text} ")
        elif text:
            self.lines.append(Line(text, "row", empty))

    def outer_cell(self) -> Cell | None:
        return next((table.cells[-1] for table in reversed(self.tables[:-1]) if table.cells), None)

    def handle_data(self, data):
        if self.hidden:
            return
        cell = self.in_cell()
        (cell.parts if cell else self.parts).append(re.sub(r"\s+", " ", data))


def lines_of(html: str) -> list[Line]:
    reader = Reader()
    reader.feed(html)
    reader.close()
    reader.flush()
    return reader.lines
