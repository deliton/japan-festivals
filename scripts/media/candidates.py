from __future__ import annotations

import argparse
import json
import re

from credit import described
from region import Region, load_region, read, write

SMALLEST = 480
FESTIVE = re.compile(
    r"祭|まつり|だんじり|地車|太鼓|神輿|盆踊|花火|戎|えびす|神事|獅子|節分|とんど|山車|渡御|やぐら|櫓|提灯|行列|茅の輪|綱引|綱曳|万灯"
    r"|湯立|舞楽|神楽|matsuri|festival|danjiri|taiko|mikoshi|bon.?odori|hanabi|firework|\bebisu|\bshinji\b|otaue|setsubun|parade",
    re.IGNORECASE,
)
NOT_FESTIVE = re.compile(r"\bstation\b|駅|\bstn\b|kaikan|torii|haiden|honden|stone lantern", re.IGNORECASE)


def from_festival(found: list[str]) -> bool:
    return any(way.startswith("Category:") for way in found) or any(
        way.startswith("article:") and FESTIVE.search(way) for way in found
    )


def problem_of(info: dict) -> str | None:
    if max(info["width"], info["height"]) < SMALLEST:
        return "small"
    return None


def use_of(title: str, found: list[str]) -> str | None:
    if from_festival(found) or (FESTIVE.search(title) and not NOT_FESTIVE.search(title)):
        return "event"
    return "place" if any(way.startswith("main:") for way in found) else None


def candidates_of(files: dict[str, list[str]], details: dict[str, dict]) -> list[dict]:
    rows = []
    for title, found in sorted(files.items()):
        use = use_of(title, found)
        if use is None or title not in details:
            continue
        problem = problem_of(details[title])
        note = described(title, details[title])["note"]
        rows.append(
            {"file": title, "use": use, "found": found, "look": not problem, "problem": problem, "licence_note": note}
        )
    return rows


def collect(region: Region) -> list[dict]:
    rows = candidates_of(read(region.work / "files.json"), read(region.work / "details.json"))
    write(region.work / "candidates.json", rows)
    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    rows = collect(load_region(parser.parse_args().region))
    counts = {use: sum(row["use"] == use for row in rows) for use in ("event", "place")}
    print(json.dumps(counts | {"to look at": sum(row["look"] for row in rows)}))


if __name__ == "__main__":
    main()
