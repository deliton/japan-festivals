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
        sakai = self.one({"municipality": "27141"}, name_ja="堺まつり", name_en="Sakai Matsuri")
        self.assertEqual(sakai[1], "sakai-matsuri-sakai")

    def test_only_the_edition_and_its_year_are_cut_from_a_name(self):
        for name, kept in (
            ("第 5 回夏まつり", "夏まつり"),
            ("令和元年度 夏祭り", "夏祭り"),
            ("神戸まつり2027", "神戸まつり"),
            ("２０２７年神戸まつり", "神戸まつり"),
            ("2027年度祭り", "祭り"),
            ("2000本の灯り", "2000本の灯り"),
            ("鎮座2030年祭", "鎮座2030年祭"),
            ("第10回目の夏まつり", "第10回目の夏まつり"),
            ("第52回", "第52回"),
            ("☆☆", "塩屋神社"),
        ):
            self.assertEqual(self.one(name_ja=name)[0], f"{kept}-神戸市垂水区", name)
        self.assertEqual(self.one(name_ja="八夜祭", name_en="8th Night Festival")[1], "8th-night-festival-tarumi-kobe")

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

    def test_the_stored_ones_are_what_the_script_makes_for_new_festivals(self):
        catalog, reference = build_db.load("open", SAMPLE)
        made = addresses.give(catalog, reference["municipalities"], {})
        stored = addresses.read(edition("open", SAMPLE).data)
        self.assertEqual(made, {number: item | {"old": []} for number, item in stored.items()})


class TwoEditionTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folders = [Path(folder.name, "open"), Path(folder.name, "private")]

    def hold(self, folder: int, held: dict, *events: dict) -> None:
        full = {"type": "matsuri", "occurrences": []}
        town = {
            "places": [place(number) for number in sorted({event["place"] for event in events})],
            "events": [event | full for event in events],
        }
        tree.write_json(tree.town_file(self.folders[folder], "catalog", "28108"), town)
        tree.write_json(tree.town_file(self.folders[folder], "addresses", "28108"), held)

    def stored(self, folder: int) -> dict:
        return tree.read_json(tree.town_file(self.folders[folder], "addresses", "28108"))

    def test_an_address_given_twice_names_the_command_that_repairs_it(self):
        same = {"ja": "秋祭り-神戸市垂水区", "en": "秋祭り-tarumi-kobe", "old": []}
        self.hold(0, {"1": same}, event(1, name_ja="秋祭り"))
        self.hold(1, {"2": same}, event(2, place=2, name_ja="秋祭り"))
        with self.assertRaisesRegex(ValueError, "1, 2. Run: .*--edition full --rename 2"):
            addresses.read(*self.folders)
        addresses.rename_one(self.folders, TOWNS, "2")
        self.assertEqual(
            self.stored(1)["2"],
            {"ja": "秋祭り-塩屋神社-神戸市垂水区", "en": "秋祭り-shioya-shrine-tarumi-kobe", "old": []},
        )
        self.assertEqual(addresses.read(*self.folders)["1"], same)

    def test_a_festival_that_moved_to_the_open_edition_keeps_both_addresses(self):
        self.hold(0, {"1": {"ja": "新", "en": "new", "old": ["旧"]}}, event(1, name_ja="新"))
        self.hold(1, {"1": {"ja": "前", "en": "new", "old": []}})
        self.assertEqual(addresses.read(*self.folders)["1"], {"ja": "新", "en": "new", "old": ["旧", "前"]})

    def test_two_shared_addresses_are_repaired_one_after_the_other(self):
        held = {
            "1": {"ja": "a", "en": "b", "old": []},
            "2": {"ja": "a", "en": "c", "old": []},
            "3": {"ja": "d", "en": "e", "old": []},
            "4": {"ja": "f", "en": "g", "old": ["d"]},
        }
        self.hold(0, held, *(event(int(number), name_ja=f"祭{number}") for number in held))
        for number in ("2", "3"):
            with self.assertRaisesRegex(ValueError, f"--rename {number}"):
                addresses.read(self.folders[0])
            addresses.rename_one(self.folders, TOWNS, number)
        self.assertEqual(addresses.read(self.folders[0])["4"], held["4"])

    def test_a_rename_leaves_the_private_address_in_the_private_folder(self):
        self.hold(0, {"1": {"ja": "前", "en": "before", "old": []}}, event(1, name_ja="公開"))
        self.hold(1, {"1": {"ja": "非公開", "en": "private", "old": []}})
        addresses.rename_one(self.folders, TOWNS, "1")
        self.assertEqual(self.stored(0)["1"]["old"], ["前", "before"])

    def test_a_festival_that_left_the_catalogue_keeps_its_address(self):
        self.hold(0, {"1": {"ja": "a", "en": "b", "old": []}})
        with self.assertRaisesRegex(SystemExit, "no longer"):
            addresses.rename_one(self.folders, TOWNS, "1")

    def test_a_private_name_never_reaches_the_open_folder(self):
        self.hold(0, {}, event(1, name_ja="公開"))
        self.hold(1, {}, event(1, name_ja="非公開"))
        addresses.give_all(self.folders, TOWNS)
        self.assertEqual(self.stored(0)["1"]["ja"], "公開-神戸市垂水区")

    def test_an_address_that_no_page_can_answer_stops_the_build(self):
        with self.assertRaisesRegex(ValueError, "Kobe-Luminarie"):
            addresses.refuse_broken({"1": {"ja": "a", "en": "Kobe-Luminarie", "old": []}})


if __name__ == "__main__":
    unittest.main()
