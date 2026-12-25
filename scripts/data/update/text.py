from __future__ import annotations

import re
import unicodedata
from html.parser import HTMLParser

HIDDEN = {"script", "style", "noscript", "template", "svg"}
BREAKS = {
    "address",
    "article",
    "aside",
    "blockquote",
    "br",
    "dd",
    "div",
    "dl",
    "dt",
    "footer",
    "form",
    "header",
    "hr",
    "li",
    "main",
    "nav",
    "ol",
    "p",
    "section",
    "table",
    "title",
    "tr",
    "ul",
}
CELLS = {"td", "th"}
HEADINGS = {f"h{number}": number for number in range(1, 7)}
GAP = " | "


class Lines(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.hidden = 0
        self.row = 0

    def handle_starttag(self, tag, attrs):
        if tag in HIDDEN:
            self.hidden += 1
        elif tag == "tr":
            self.row += 1
            self.parts.append("\n")
        elif tag in CELLS:
            self.parts.append(GAP)
        elif tag in HEADINGS:
            self.parts.append(" " if self.row else f"\n{'#' * HEADINGS[tag]} ")
        elif tag in BREAKS:
            self.parts.append(" " if self.row else "\n")

    def handle_endtag(self, tag):
        if tag in HIDDEN:
            self.hidden = max(0, self.hidden - 1)
        elif tag == "tr":
            self.row = max(0, self.row - 1)
            self.parts.append("\n")
        elif tag in BREAKS or tag in HEADINGS:
            self.parts.append(" " if self.row else "\n")

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(re.sub(r"\s+", " ", data))


def plain(text: str) -> str:
    return unicodedata.normalize("NFKC", text)


def lines_of(html: str) -> list[str]:
    reader = Lines()
    reader.feed(html)
    reader.close()
    lines = (re.sub(r"\s+", " ", line).strip(" |") for line in plain("".join(reader.parts)).split("\n"))
    return [line for line in lines if line.strip("# ")]
