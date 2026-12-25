#!/usr/bin/env python3
import argparse
import hashlib
import json
import shutil
import sqlite3
import zlib
from pathlib import Path

CHECKED = "2027-10-03"
COUNTS = [2, 5, 10, 0, 1, 1, 2, 6, 38, 12, 23, 2, 0, 2, 6, 11, 25, 4, 2, 0, 0, 1, 2, 3, 1, 0, 2, 0, 0, 1, 1]
AKASHI = (34.6491, 134.9932)
MOTIFS = ["mikoshi", "danjiri", "futon_daiko", "lion_dance", "sea_procession", "lantern", "kagura", "general"]
TOWNS = [("見本東町", "Mihon Higashimachi"), ("見本西町", "Mihon Nishimachi"), ("見本浜", "Mihonhama")]
CITY = "99001"
FAR_CITIES = ("99002", "99003")
KANJI = "一二三四五六七八九"

STORY = {
    "ja": {
        "about": "これは画面を確かめるための見本の文章です。実在する祭りの説明ではありません。",
        "history": "見本の行事なので、由来はありません。ここには、出典をもとに書いた由来と歴史が入ります。",
    },
    "en": {
        "about": "This is sample text for checking the screens. It does not describe a real festival.",
        "history": "This sample has no history. A text written from the sources goes here.",
    },
}


class Sample:
    def __init__(self, path: Path) -> None:
        self.db = sqlite3.connect(path)
        self.number = 900000

    def add(self, table: str, **values: object) -> None:
        names = ", ".join(values)
        marks = ", ".join("?" for _ in values)
        self.db.execute(f"INSERT INTO {table} ({names}) VALUES ({marks})", list(values.values()))

    def event(self, name: tuple[str, str], when: dict, place: dict, **facts: object) -> int:
        self.number += 1
        number = self.number
        self.add(
            "place",
            id=number,
            name_ja=name[0],
            name_en=name[1],
            kind=place.get("kind", "shrine"),
            municipality_code=place.get("city", CITY),
            town_ja=TOWNS[number % 3][0],
            town_en=TOWNS[number % 3][1],
            lat=place["lat"],
            lon=place["lon"],
            position_precision=place.get("precision", "point"),
        )
        event = {
            "type": "matsuri",
            "has_fireworks": 0,
            "category": "shrine",
            "scale": "neighbourhood",
            "motif": MOTIFS[number % len(MOTIFS)],
            "title_ja": "秋祭り",
            "title_en": "Autumn Festival",
            "name_ja": f"{name[0]} 秋祭り",
            "name_en": f"{name[1]} Autumn Festival",
            "slug_ja": f"sample-{number}",
            "slug_en": f"sample-{number}",
        }
        self.add("event", id=number, place_id=number, **(event | facts))
        self.add("occurrence", id=number, event_id=number, year=2027, checked_on=CHECKED, **when)
        return number

    def story(self, event: int) -> None:
        for language, text in STORY.items():
            content = json.dumps(text, ensure_ascii=False).encode()
            packer = zlib.compressobj(9, zlib.DEFLATED, -15)
            packed = packer.compress(content) + packer.flush()
            self.add(
                "event_text",
                event_id=event,
                lang=language,
                history_subject="festival",
                content=packed,
                content_sha256=hashlib.sha256(content).hexdigest(),
                origin="own",
                licence="own",
            )

    def facts(self, event: int, facts: dict[str, tuple[str, str]]) -> None:
        for key, value in facts.items():
            self.add("event_fact", event_id=event, key=key, value_ja=value[0], value_en=value[1], source_id="sample")

    def rule(self, event: int, **values: object) -> None:
        self.add("rule", event_id=event, stability="matched_recent_year", **values)

    def past(self, event: int, days: list[str]) -> None:
        for day in days:
            self.add("past_date", event_id=event, year=int(day[:4]), main_day=day, state="held")


def neighbourhood(sample: Sample) -> None:
    index = 0
    for day, count in enumerate(COUNTS, start=1):
        for _ in range(count):
            index += 1
            digits = "".join(KANJI[int(digit) - 1] if digit != "0" else "〇" for digit in str(index))
            angle, reach = index * 2.4, 0.012 + 0.0016 * (index % 90)
            place = {
                "lat": AKASHI[0] + abs(reach * ((angle * 7) % 2 - 0.4)),
                "lon": AKASHI[1] + reach * 1.6 * ((angle * 3) % 2 - 1),
                "precision": "town" if index % 7 == 0 else "point",
            }
            unsure = day in (1, 5, 6, 7, 22, 25) or index % 5 == 0
            date = f"2027-10-{day:02d}"
            state = "uncertain" if unsure else "expected"
            sample.event(
                (f"見本{digits}神社", f"Mihon No. {index} Shrine"),
                {"start_date": date, "end_date": date, "month": 10, "state": state},
                place,
            )


def confirmed(sample: Sample) -> None:
    event = sample.event(
        ("見本港", "Mihon Harbour"),
        {"start_date": "2027-10-16", "end_date": "2027-10-16", "month": 10, "state": "confirmed"},
        {"lat": 34.6817, "lon": 135.1883, "kind": "venue", "city": CITY, "precision": "venue"},
        name_ja="見本みなと花火大会",
        name_en="Mihon Harbour Fireworks",
        title_ja="花火大会",
        title_en="Fireworks",
        category="community",
        type="fireworks",
        has_fireworks=1,
        scale="regional",
        motif="fireworks",
        official_url="https://example.com/",
    )
    sample.story(event)
    sample.facts(
        event,
        {
            "launch_time": ("19:30から20:20（見本）", "7:30 to 8:20 pm (sample)"),
            "shells": ("約5000発（見本）", "About 5,000 (sample)"),
            "viewing_areas": ("見本港の芝生広場", "The lawn at Mihon Harbour"),
        },
    )
    sample.rule(event, kind="nth_weekday", month=10, nth=3, weekday=5, length=1, basis="announcement")


def platinum(sample: Sample) -> None:
    event = sample.event(
        ("見本八幡宮", "Mihon Hachimangu"),
        {"start_date": "2027-10-09", "end_date": "2027-10-10", "month": 10, "state": "expected"},
        {"lat": 36.1461, "lon": 137.2522, "city": FAR_CITIES[0], "precision": "town"},
        name_ja="見本の大祭",
        name_en="Great Festival of Mihon",
        scale="national",
        motif="danjiri",
        is_platinum=1,
    )
    sample.story(event)
    sample.rule(event, kind="fixed_date", month=10, day=9, length=2, basis="two_sources")
    sample.past(event, ["2026-10-09", "2025-10-09"])
    for criterion, statement in (("heritage", "見本の登録"), ("national_list", "見本の一覧")):
        sample.add(
            "platinum_criterion",
            event_id=event,
            criterion=criterion,
            statement_ja=f"{statement}（画面確認用）",
            statement_en="Sample entry for checking the screen",
            source_url="https://example.com/",
            checked_on=CHECKED,
        )


def undated(sample: Sample) -> None:
    sample.event(
        ("見本川", "Mihon River"),
        {"start_date": None, "end_date": None, "month": 11, "state": "month_only"},
        {"lat": 36.0836, "lon": 140.2042, "kind": "venue", "city": FAR_CITIES[1], "precision": "town"},
        name_ja="見本全国花火競技大会",
        name_en="Mihon National Fireworks Competition",
        title_ja=None,
        title_en=None,
        category="community",
        type="fireworks",
        has_fireworks=1,
        scale="national",
        motif="fireworks",
        is_platinum=1,
    )


def cancelled(sample: Sample) -> None:
    sample.event(
        ("見本小学校", "Mihon Elementary School"),
        {"start_date": None, "end_date": None, "month": 8, "state": "cancelled"},
        {"lat": 34.68, "lon": 134.93, "kind": "venue"},
        name_ja="見本夏まつり",
        name_en="Mihon Summer Festival",
        category="community",
        motif="summer_night",
    )


def detailed(sample: Sample) -> None:
    event = sample.event(
        ("見本天満宮", "Mihon Tenmangu"),
        {"start_date": "2027-10-09", "end_date": "2027-10-10", "month": 10, "state": "expected"},
        {"lat": 34.6553, "lon": 134.9983},
        motif="futon_daiko",
    )
    sample.story(event)
    sample.facts(event, {"stalls": ("屋台あり（見本）", "Food stalls (sample)")})
    sample.db.execute(
        "UPDATE occurrence SET alternative_start = '2027-10-16', alternative_end = '2027-10-17' WHERE id = ?", (event,)
    )
    sample.rule(event, kind="weekend_of_nth_sunday", month=10, nth=2, length=2, basis="shrine")
    sample.past(event, ["2026-10-11", "2023-10-08", "2016-10-09", "2015-10-11"])
    spot = {"lat": 34.6606, "lon": 134.9832}
    when = {"start_date": "2027-10-23", "end_date": "2027-10-23", "month": 10, "state": "expected"}
    for name in (("見本大社", "Mihon Taisha"), ("見本若宮", "Mihon Wakamiya")):
        sample.event(name, when, spot)


def main() -> None:
    parser = argparse.ArgumentParser(description="Adds clearly labelled sample festivals to a copy of the database")
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    chosen = parser.parse_args()
    chosen.out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(chosen.source, chosen.out)
    sample = Sample(chosen.out)
    sample.add("source", id="sample", name_ja="見本の出典", name_en="Sample source", terms="CC0")
    for code, prefecture, city in (
        (CITY, ("兵庫県", "Hyogo"), ("見本市", "Mihon")),
        (FAR_CITIES[0], ("岐阜県", "Gifu"), ("見本山市", "Mihonyama")),
        (FAR_CITIES[1], ("茨城県", "Ibaraki"), ("見本川市", "Mihongawa")),
    ):
        sample.add(
            "municipality",
            code=code,
            prefecture_ja=prefecture[0],
            prefecture_en=prefecture[1],
            name_ja=city[0],
            name_en=city[1],
        )
    for fill in (detailed, platinum, confirmed, undated, cancelled, neighbourhood):
        fill(sample)
    sample.db.execute("UPDATE meta SET value = ? WHERE key = 'updated_on'", (CHECKED,))
    sample.db.execute("UPDATE meta SET value = 'ios screens' WHERE key = 'synthetic'")
    sample.db.commit()
    print(sample.db.execute("SELECT count(*) FROM event").fetchone()[0], "events in", chosen.out)


if __name__ == "__main__":
    main()
