import tempfile
import unittest
from pathlib import Path

import addresses
import build_db
import tree
from editions import SAMPLE, edition

TOWNS = [
    {"code": "28108", "name_ja": "神戸市垂水区", "name_en": "Tarumi-ku, Kobe"},
    {"code": "27141", "name_ja": "堺市堺区", "name_en": "Sakai-ku, Sakai"},
]


def place(number: int, **changes) -> dict:
    names = {"name_ja": "塩屋神社", "name_reading": "しおやじんじゃ", "name_en": "Shioya Shrine"}
    return {"id": number, "municipality": "28108", "town_ja": "塩屋町", "town_en": "Shioyacho", **names, **changes}


def event(number: int, **changes) -> dict:
    return {"id": number, "place": 1, "name_ja": "", "name_en": None, "title_ja": None, "title_en": None, **changes}


def given(events: list[dict], places: list[dict], held: dict | None = None) -> dict:
    return addresses.give({"places": places, "events": events}, TOWNS, held or {})


class AddressTests(unittest.TestCase):
    def one(self, changed_place: dict | None = None, **changes) -> tuple[str, str]:
        found = given([event(1, **changes)], [place(1, **(changed_place or {}))])["1"]
        return found["ja"], found["en"]

    def test_the_name_and_the_town_make_the_address(self):
        titled = {"name_ja": "塩屋神社 秋祭り", "title_ja": "秋祭り", "title_en": "Autumn Festival"}
        self.assertEqual(
            self.one(**titled), ("塩屋神社-秋祭り-神戸市垂水区", "shioya-shrine-autumn-festival-tarumi-kobe")
        )

    def test_a_reading_nobody_verified_stays_in_japanese(self):
        titled = {"name_ja": "塩屋神社 秋祭り", "title_ja": "秋祭り", "title_en": "Autumn Festival"}
        self.assertEqual(self.one({"name_reading": None}, **titled)[1], "塩屋神社-autumn-festival-tarumi-kobe")
        self.assertEqual(self.one(name_ja="平野南フェスティバル")[1], "平野南フェスティバル-tarumi-kobe")

    def test_a_festival_that_only_has_the_name_of_its_place(self):
        self.assertEqual(
            self.one(name_ja="塩屋神社"), ("塩屋神社の祭り-神戸市垂水区", "festival-at-shioya-shrine-tarumi-kobe")
        )

    def test_marks_editions_and_repeated_towns_are_left_out(self):
        self.assertEqual(
            self.one(name_ja="第32回 神戸ルミナリエ", name_en="32nd Kōbe's Luminarie"),
            ("神戸ルミナリエ-神戸市垂水区", "kobes-luminarie-tarumi-kobe"),
        )
        self.assertEqual(
            self.one({"municipality": "27141"}, name_ja="堺まつり", name_en="Sakai Matsuri")[1][-6:], "-sakai"
        )

    def test_a_shared_name_gets_the_place_then_the_street_then_a_number(self):
        places = [place(number, name_ja=name) for number, name in enumerate(("甲神社", "乙神社", "乙神社"), start=1)]
        events = [event(number, place=min(number, 3), name_ja="秋祭り") for number in range(1, 5)]
        self.assertEqual(
            [item["ja"] for item in given(events, places).values()],
            [
                "秋祭り-神戸市垂水区",
                "秋祭り-乙神社-神戸市垂水区",
                "秋祭り-乙神社-塩屋町-神戸市垂水区",
                "秋祭り-乙神社-神戸市垂水区-2",
            ],
        )

    def test_a_corrected_name_changes_nothing_until_somebody_asks(self):
        places, before = [place(1)], given([event(1, name_ja="秋まつり")], [place(1)])
        corrected = {"places": places, "events": [event(1, name_ja="秋祭り")]}
        self.assertEqual(addresses.give(corrected, TOWNS, before), {})
        after = addresses.rename(corrected, TOWNS, before, "1")
        self.assertEqual(after["ja"], "秋祭り-神戸市垂水区")
        self.assertEqual(after["old"], ["秋まつり-神戸市垂水区", "秋まつり-tarumi-kobe"])
        self.assertEqual(addresses.rename(corrected, TOWNS, {"1": after}, "1"), after)

    def test_an_old_address_is_never_given_to_another_festival(self):
        held = {"1": {"ja": "a", "en": "b", "old": ["秋祭り-神戸市垂水区"]}}
        found = given([event(1), event(2, name_ja="秋祭り")], [place(1)], held)
        self.assertEqual(found["2"]["ja"], "秋祭り-塩屋神社-神戸市垂水区")


class StoredAddressTests(unittest.TestCase):
    def test_the_build_says_what_to_run_when_an_address_is_missing(self):
        catalog = tree.read_tree(edition("open", SAMPLE).data)
        with self.assertRaisesRegex(ValueError, r"addresses\.py --edition full"):
            addresses.attach(catalog, {}, "full")

    def test_an_address_belongs_to_one_festival(self):
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            town = {"1": {"ja": "a", "en": "b", "old": []}, "2": {"ja": "c", "en": "a", "old": []}}
            tree.write_json(tree.town_file(data, "addresses", "28108"), town)
            with self.assertRaisesRegex(ValueError, "two festivals"):
                addresses.read(data)

    def test_the_stored_ones_are_what_the_script_makes_for_new_festivals(self):
        catalog, reference = build_db.load("open", SAMPLE)
        made = addresses.give(catalog, reference["municipalities"], {})
        self.assertEqual(made, addresses.read(edition("open", SAMPLE).data))


if __name__ == "__main__":
    unittest.main()
