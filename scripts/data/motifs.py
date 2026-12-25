from __future__ import annotations

import re

RULES = (
    ("sea_procession", r"海上渡御|舟神事|船渡御"),
    ("futon_daiko", r"布団太鼓|ふとん太鼓"),
    ("danjiri", r"だんじり|地車"),
    ("lion_dance", r"獅子舞"),
    ("mikoshi", r"神輿|みこし|神幸祭"),
    ("setsubun", r"節分|追儺"),
    ("ebisu", r"えびす|戎|蛭子|初詣"),
    ("fire", r"左義長|とんど|どんど|火祭"),
    ("tanabata", r"七夕"),
    ("lantern", r"灯籠|提灯|灯ろう"),
    ("kagura", r"神楽|翁舞"),
    ("bon_dance", r"盆踊|盆おどり|おどり大会"),
    ("fireworks", r"花火|HANABI"),
    ("summer_night", r"夏祭|夏まつり|夏の夕べ|縁日|思い出夏"),
)
MOTIFS = tuple(name for name, _ in RULES) + ("general",)


def motif_of(event: dict) -> str:
    if event["type"] == "fireworks":
        return "fireworks"
    shown = re.sub(r"^\S*(?:神社|宮|寺)(?=\s|$)", "", event["name_ja"])
    for text in (f"{shown} {event['title_ja'] or ''}", event["highlight_ja"] or ""):
        for name, pattern in RULES:
            if re.search(pattern, text):
                return name
    return "general"
