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

    def id_of(self, code: str, kind: str, key: str) -> int:
        full = f"{kind}|{code}|{plain(key)}"
        if full not in self.ids:
            self.ids[full] = self.next_id(kind, code)
        return self.ids[full]

    def adopt(self, code: str, name: str) -> str:
        lasting = f"event|{code}|{plain(lasting_name(name))}"
        dated = f"event|{code}|{plain(name)}"
        if lasting not in self.ids and dated in self.ids:
            self.ids[lasting] = self.ids[dated]
        return lasting

    def shared_name(self, code: str, key: str, place: str) -> int:
        at_place = f"{key}@{plain(place)}"
        owned = {number for name, number in self.ids.items() if name.startswith(f"{key}@")}
        if at_place not in self.ids:
            free = key in self.ids and self.ids[key] not in owned
            self.ids[at_place] = self.ids[key] if free else self.next_id("event", code)
            self.ids.setdefault(key, self.ids[at_place])
        return self.ids[at_place]

    def event_ids(self, code: str, events: list[dict]) -> list[int]:
        names = Counter(plain(lasting_name(event["name_ja"])) for event in events)
        numbers = []
        for event in events:
            key = self.adopt(code, event["name_ja"])
            if names[plain(lasting_name(event["name_ja"]))] > 1:
                numbers.append(self.shared_name(code, key, event["place"]["name_ja"]))
            else:
                self.ids.setdefault(key, self.next_id("event", code))
                numbers.append(self.ids[key])
        return numbers

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        text = json.dumps(self.ids, ensure_ascii=False, indent=1, sort_keys=True)
        self.path.write_text(text + "\n", "utf-8")
