from __future__ import annotations

import re
import unicodedata

CJK = "\u3005\u3007\u3040-\u309f\u30fc\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff"
RUNS = re.compile(rf"[{CJK}]+|[0-9a-z]+")


def fold(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).lower()
    text = "".join(chr(ord(char) - 0x60) if "\u30a1" <= char <= "\u30f6" else char for char in text)
    decomposed = unicodedata.normalize("NFD", text)
    kept = "".join(
        char for char in decomposed if unicodedata.category(char) != "Mn" or char in "\u3099\u309a"
    )
    return unicodedata.normalize("NFC", kept)


def tokens(text: str | None) -> list[str]:
    found: list[str] = []
    for run in RUNS.findall(fold(text or "")):
        if run[0].isascii():
            found.append(run)
        else:
            found.extend(run[index : index + 2] for index in range(len(run)))
    return found


def indexed(*texts: str | None) -> str:
    return " ".join(token for text in texts for token in tokens(text))
