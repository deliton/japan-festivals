from __future__ import annotations

import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

COUNTER = 10000
EDITION = re.compile(r"^第\s*\d+\s*回\s*|(?<!\d)20\d\d年?(?!\d)|令和\s*[\d元]+年度?")


def plain(name: str) -> str:
    text = unicodedata.normalize("NFKC", name)
    return re.sub(r"[\s・･「」『』()（）]", "", text)


def lasting_name(name: str) -> str:
    text = EDITION.sub("", name)
    return re.sub(r"\s+", " ", text).strip() or name


class Ledger:
    def __init__(self, path: Path):
        self.path = path
        self.ids: dict[str, int] = json.loads(path.read_text("utf-8")) if path.exists() else {}

    def next_id(self, kind: str, code: str) -> int:
        base = int(code) * COUNTER
        prefix = f"{kind}|"
        taken = [n for name, n in self.ids.items() if name.startswith(prefix) and base < n < base + COUNTER]
        return max(taken, default=base) + 1

    def id_of(self, code: str, kind: str, names: list[str], known: int | None = None) -> int:
        keys = [f"{kind}|{code}|{name}" for name in names]
        number = known or next((self.ids[key] for key in keys if key in self.ids), None)
        number = number or self.next_id(kind, code)
        for key in keys:
            self.ids.setdefault(key, number)
        return number

    def event_id(self, code: str, event: dict) -> int:
        name = f"{plain(lasting_name(event['name_ja']))}@{plain(event['place']['name_ja'])}"
        return self.id_of(code, "event", [name], event.get("id"))

    def event_ids(self, code: str, events: list[dict]) -> list[int]:
        kept = [event for event in events if event.get("id")]
        numbers = {id(event): self.event_id(code, event) for event in [*kept, *events]}
        counts = Counter(numbers.values())
        twice = [event["name_ja"] for event in events if counts[numbers[id(event)]] > 1]
        if twice:
            raise ValueError(f"{code}: give these festivals different names: {', '.join(twice)}")
        return [numbers[id(event)] for event in events]

    def place_id(self, code: str, place: dict) -> int:
        spot = plain(place.get("town_ja") or place.get("address_ja") or "")
        name = plain(place["name_ja"])
        names = [place["qid"]] if place.get("qid") else [f"{name}@{spot}" if spot else name]
        return self.id_of(code, "place", names, place.get("id"))

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        text = json.dumps(self.ids, ensure_ascii=False, indent=1, sort_keys=True)
        self.path.write_text(text + "\n", "utf-8")
