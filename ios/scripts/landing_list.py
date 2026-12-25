#!/usr/bin/env python3
import argparse
import sqlite3
from pathlib import Path

TOWNS = {
    "kishiwada": ("岸和田", "Kishiwada", 34.4599, 135.3777),
    "tennoji": ("天王寺", "Tennoji", 34.6473, 135.5139),
    "sannomiya": ("三宮", "Sannomiya", 34.6946, 135.1955),
    "tarumi": ("垂水", "Tarumi", 34.6297, 135.0537),
}
SENNAN = ("kishiwada", "tennoji", "sannomiya")
OSAKA = ("tennoji", "kishiwada", "sannomiya")
KOBE = ("sannomiya", "tarumi", "tennoji")
FESTIVALS = [
    (272020001020270, "2027-09-14", SENNAN),
    (271270001020270, "2027-07-20", OSAKA),
    (1349020270, "2027-10-05", KOBE),
]
FIREWORKS = [
    (271270002020270, "2027-07-20", OSAKA),
    (271270064020270, "2027-10-05", OSAKA),
    (1423020270, "2027-10-05", KOBE),
]
FULL_MONTH = "2027-10-05"
LANGUAGES = {"ja": "-yoibiLanguage ja", "en": "-yoibiLanguage en -AppleLanguages (en) -AppleLocale en_US"}
CREDITS = """
    SELECT event.name_ja, image.kind, author, source_name, licence, coalesce(licence_url, ''), coalesce(page_url, ''),
      coalesce(credit_line, '')
    FROM event_image
    JOIN image ON image.id = image_id
    JOIN event ON event.id = event_id
    ORDER BY event.id, image.id
"""


def best(database: sqlite3.Connection, choices: list[tuple]) -> tuple:
    def rank(choice: tuple) -> int:
        sql = """
            SELECT max(CASE kind WHEN 'place' THEN 1 ELSE 2 END)
            FROM image
            JOIN event_image ON image_id = image.id
            JOIN occurrence USING (event_id)
            WHERE occurrence.id = ?
        """
        return database.execute(sql, (choice[0],)).fetchone()[0] or 0

    known = [
        choice for choice in choices if database.execute("SELECT 1 FROM occurrence WHERE id = ?", choice[:1]).fetchone()
    ]
    return max(known, key=rank)


def places(chosen: tuple[str, ...], language: str) -> str:
    column = list(LANGUAGES).index(language)
    return "-places " + ",".join(f"{TOWNS[name][column]}:{TOWNS[name][2]}:{TOWNS[name][3]}" for name in chosen)


def rows(database: sqlite3.Connection) -> list[str]:
    festival, day, towns = best(database, FESTIVALS)
    fireworks, fireworks_day, fireworks_towns = best(database, FIREWORKS)
    screens = [
        ("list", 12, day, towns, "-screen list"),
        ("event", 12, day, towns, f"-screen event -event {festival}"),
        ("fireworks", 12, fireworks_day, fireworks_towns, f"-screen event -event {fireworks}"),
        ("calendar", 6, FULL_MONTH, OSAKA, "-screen calendar"),
        ("map", 15, FULL_MONTH, OSAKA, "-screen map"),
        ("places", 5, day, towns, "-screen places"),
    ]
    found = ["warm-up|light|large|12|-screen list"]
    for language, setting in LANGUAGES.items():
        for look in ("light", "dark"):
            for name, pause, today, start, screen in screens:
                chosen = f"{screen} -today {today} {places(start, language)} {setting} -adFrames NO"
                found.append(f"{name}-{language}-{look}|{look}|large|{pause}|{chosen}")
    return found


def main() -> None:
    parser = argparse.ArgumentParser(description="Lists the screens for the landing page and the credits of the photos")
    parser.add_argument("--database", type=Path, required=True)
    parser.add_argument("--list", type=Path, required=True)
    parser.add_argument("--credits", type=Path, required=True)
    chosen = parser.parse_args()
    database = sqlite3.connect(chosen.database)
    chosen.list.write_text("\n".join(rows(database)) + "\n", encoding="utf-8")
    titles = "festival\tkind\tauthor\tsource\tlicence\tlicence page\tphoto page\tcredit line"
    credits = ["\t".join(str(value) for value in row) for row in database.execute(CREDITS)]
    chosen.credits.write_text("\n".join([titles, *credits]) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
