from __future__ import annotations

import argparse
import json
import re
from collections.abc import Iterator

from discover import article_address, article_title
from region import Region, load_region, read, write

HEADING = re.compile(r"^(=+)\s*([^=\n]+?)\s*=+\s*$", re.MULTILINE)
ABOUT_EVENTS = re.compile(r"祭事|祭礼|行事|例祭|秋祭|祭日|神事|祭り|まつり|年中")
NOT_EVENTS = re.compile(r"祭神")
DATED = re.compile(r"^[;*:\s]*(\d{1,2})月\s*(?:\d|第|上旬|中旬|下旬|初|末)")
MONTH = re.compile(r"^[;*:]*\s*(\d{1,2})月\s*$")
RULES = (
    (
        re.compile(
            r"<!--.*?-->|<gallery.*?</gallery>|<ref[^>]*/>|<ref.*?</ref>|^\{\|.*?^\|\}", re.DOTALL | re.MULTILINE
        ),
        "",
    ),
    (
        re.compile(r"\[\[(?:ファイル|File|画像|Image|Category)[^\[\]]*(?:\[\[[^\]]*\]\][^\[\]]*)*\]\]", re.IGNORECASE),
        "",
    ),
    (re.compile(r"\{\{(?:読み仮名|ruby|読み仮名_ruby不使用)\|([^|}]*)\|([^|}]*)[^}]*\}\}", re.IGNORECASE), r"\1(\2)"),
    (re.compile(r"\{\{(?:仮リンク|lang\|ja)\|([^|}]*)[^}]*\}\}", re.IGNORECASE), r"\1"),
    (re.compile(r"\[\[[^|\]]*\|([^\]]*)\]\]"), r"\1"),
    (re.compile(r"\[\[([^\]]*)\]\]"), r"\1"),
    (re.compile(r"\[https?://\S+ ([^\]]*)\]"), r"\1"),
    (re.compile(r"'{2,}"), ""),
    (re.compile(r"<br ?/?>"), " "),
    (re.compile(r"<[^>]+>"), ""),
)
TEMPLATE = re.compile(r"\{\{[^{}]*\}\}")


def plain_text(source: str) -> str:
    for pattern, replacement in RULES:
        source = pattern.sub(replacement, source)
    before = None
    while before != source:
        before, source = source, TEMPLATE.sub("", source)
    return re.sub(r"\n{2,}", "\n", source).strip()


def sections(source: str) -> Iterator[tuple[int, str, str]]:
    parts = HEADING.split(source)
    yield 0, "", parts[0]
    for start in range(1, len(parts), 3):
        yield len(parts[start]), parts[start + 1], parts[start + 2]


def event_sections(source: str) -> Iterator[tuple[str, str]]:
    parent = 0
    for level, heading, body in sections(source):
        if parent and level > parent:
            yield heading, plain_text(body)
        elif ABOUT_EVENTS.search(heading) and not NOT_EVENTS.search(heading):
            parent = level
            yield heading, plain_text(body)
        else:
            parent = 0


def lines_of(source: str) -> list[dict]:
    rows = []
    for heading, body in event_sections(source):
        month = None
        for line in body.split("\n"):
            alone = MONTH.match(line)
            if alone:
                month = int(alone[1])
                continue
            dated = DATED.match(line)
            text = re.sub(r"^[*:;#\s]+", "", line).strip()
            if text:
                rows.append({"section": heading, "month": int(dated[1]) if dated else month, "text": text})
    return rows


def collect(region: Region) -> list[dict]:
    items = read(region.work / "items.json")
    owners = {article_title(row["article"]): (item, row) for item, row in items.items() if "article" in row}
    found = []
    for title, article in read(region.work / "articles.json").items():
        lines = lines_of(article["text"])
        item, row = owners.get(title, (None, {}))
        if lines:
            found.append(
                {
                    "article": title,
                    "url": article_address(title),
                    "revision": article["revision"],
                    "licence": "CC BY-SA 4.0",
                    "wikidata": item,
                    "town": row.get("town"),
                    "position": row.get("position"),
                    "lines": lines,
                }
            )
    write(region.work / "festival_lines.json", found)
    return found


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    found = collect(load_region(parser.parse_args().region))
    print(json.dumps({"articles": len(found), "lines": sum(len(row["lines"]) for row in found)}))


if __name__ == "__main__":
    main()
