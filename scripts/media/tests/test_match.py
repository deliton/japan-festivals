import tempfile
import unittest
from pathlib import Path

from match import key, match
from region import Region, items_of_places, read, write

OSAKA = Region("27", "大阪府", "Osaka", "Q1", (), (), ())


def place(number, name, town="27141", item=None, kind="shrine"):
    return {"id": number, "name_ja": name, "municipality": town, "wikidata": item, "kind": kind}


def event(number, name, where):
    return {"id": number, "name_ja": name, "place": where}


PLACES = [
    place(1, "開口神社", item="Q1"),
    place(2, "菅原神社"),
    place(3, "發光院", item="Q3"),
    place(4, "勝鬘院", "27109", "Q4"),
    place(5, "小学校", kind="venue"),
]
EVENTS = [
    event(10, "開口神社 八朔祭", 1),
    event(11, "菅原神社 八朔祭", 2),
    event(12, "とんど祭（開口神社）", 1),
    event(13, "愛染まつり", 3),
    event(14, "愛染まつり", 4),
    event(15, "夏まつり", 1),
    event(16, "夏祭り", 5),
]


def subject(name, town="27141", events=()):
    return {"name_ja": name, "municipality": town, "events": list(events)}


class MatchTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.media = self.root / "data" / "media"
        write(self.root / "data" / "catalog" / "27" / "27141.json", {"events": EVENTS, "places": PLACES})
        write(self.media / "reviews" / "27.json", [{"of": "Q1", "use": "place"}, {"of": "Q3", "use": "dropped"}])

    def match(self, **subjects):
        path = self.media / "subjects" / "27.json"
        write(path, subjects)
        report = match(OSAKA, self.root, self.media)
        return report, {name: row["events"] for name, row in read(path).items()}

    def test_spelling_brackets_and_the_name_of_the_place_do_not_matter(self):
        self.assertEqual(key("八朔まつり（開口神社）"), key("八朔 祭り"))
        _, events = self.match(
            a=subject("開口神社 八朔祭り"), b=subject("開口神社 とんど祭"), c=subject("とんどまつり")
        )
        self.assertEqual(events, {"a": [10], "b": [12], "c": [12]})

    def test_the_same_name_in_another_town_is_another_festival(self):
        _, events = self.match(sakai=subject("愛染まつり"), tennoji=subject("愛染まつり", "27109"))
        self.assertEqual(events, {"sakai": [13], "tennoji": [14]})

    def test_two_festivals_of_the_same_name_are_left_to_a_person(self):
        report, events = self.match(summer=subject("夏祭"))
        self.assertEqual(events, {"summer": []})
        self.assertEqual(len(report["to decide by hand"]), 1)
        self.assertIn("15 夏まつり (開口神社)", report["to decide by hand"][0])

    def test_what_a_person_wrote_stays_and_a_lost_id_is_named(self):
        report, events = self.match(a=subject("開口神社 八朔祭", events=[11, 99]))
        self.assertEqual(events, {"a": [11, 99]})
        self.assertEqual(report["gone from the catalogue"], ["a: 99"])

    def test_a_town_the_catalogue_has_not_read_asks_nothing(self):
        report, events = self.match(a=subject("天神祭", "27127"))
        self.assertEqual((report["to decide by hand"], events), ([], {"a": []}))

    def test_a_second_run_changes_nothing(self):
        _, first = self.match(a=subject("開口神社 八朔祭"))
        report = match(OSAKA, self.root, self.media)
        self.assertEqual((report["linked now"], first), ([], {"a": [10]}))

    def test_shrines_without_a_picture_are_listed(self):
        report, _ = self.match()
        self.assertEqual(
            report["shrines and temples without a picture"], ["2 菅原神社 no item", "3 發光院 Q3", "4 勝鬘院 Q4"]
        )

    def test_an_item_chosen_by_hand_fills_a_gap_and_replaces_nothing(self):
        write(self.media / "places" / "27.json", {"1": "Q9", "2": "Q2"})
        self.assertEqual(items_of_places(OSAKA, PLACES, self.media), {1: "Q1", 2: "Q2", 3: "Q3", 4: "Q4"})
