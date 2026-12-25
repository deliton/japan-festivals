import unittest

from check import problems_of
from reduce import reduce_town

from tests.samples import CITY, HOSTS, festival, held


def problems(**more):
    return problems_of({"events": [festival(**more)]})


class CheckTests(unittest.TestCase):
    def test_a_sound_festival_has_nothing_to_look_at(self):
        self.assertEqual(problems(rule="S:10:2", dates=[held("2026-10-11", quote="10月11日（日）")]), [])

    def test_a_weekday_that_does_not_fit_the_year_is_found(self):
        self.assertIn("10/11 is 土", problems(dates=[held("2026-10-11", quote="10月11日(土曜日)")])[0])

    def test_the_next_year_is_looked_at_too(self):
        day = {"start": "2027-01-09", "end": "2027-01-11", "url": CITY, "quote": "1月9日（日）"}
        self.assertIn("1/9 is 日", problems(date_2027=day)[0])

    def test_slips_in_days_and_rules_are_found(self):
        self.assertIn("ends before", problems(dates=[held("2026-10-11", "2026-10-10")])[0])
        self.assertIn("gives 2026-10-11", problems(rule="S:10:2", dates=[held("2026-10-04")])[0])
        self.assertIn("unknown", problems(rule="LUNAR:1")[0])


class ReduceTests(unittest.TestCase):
    def test_only_name_date_and_place_leave_the_private_catalogue(self):
        source = {"source": "example-city", "url": CITY, "checked_on": "2026-12-25"}
        event = {
            "id": 1,
            "place": 5,
            "name_ja": "秋祭り",
            "highlight_ja": "屋台が並ぶ",
            "note": "x",
            "sources": [source],
        }
        banned = event | {"id": 2, "sources": [{"source": "banned", "url": "https://banned.example/"}]}
        place = {"id": 5, "registry": "77", "name_ja": "例神社", "address_ja": "本町1", "town_ja": "本町"}
        full = {"places": [place], "events": [event, banned]}
        town, left_out = reduce_town(full, {"places": [], "events": []}, HOSTS)
        self.assertEqual([row["id"] for row in town["events"]], [1])
        self.assertEqual(left_out, ["秋祭り"])
        self.assertIsNone(town["events"][0]["highlight_ja"])
        self.assertNotIn("note", town["events"][0])
        self.assertEqual((town["places"][0]["address_ja"], town["places"][0]["town_ja"]), (None, "本町"))


if __name__ == "__main__":
    unittest.main()
