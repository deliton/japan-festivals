import unittest

from check import problems_of
from reduce import reduce_town

from tests.samples import ARTICLE, CITY, HOSTS, festival, held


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

    def test_a_year_before_the_rule_began_is_not_a_slip(self):
        dates = [held("2024-12-23"), held("2026-12-20")]
        self.assertEqual(len(problems(rule="S:12:3", dates=dates)), 1)
        self.assertEqual(problems(rule="S:12:3", rule_since=2026, dates=dates), [])


def row(number, urls, **more):
    names = {CITY: "example-city", ARTICLE: "wikipedia"}
    sources = [{"source": names.get(url, "banned"), "url": url, "checked_on": "2026-12-25"} for url in urls]
    event = {
        "id": number,
        "place": 5,
        "name_ja": "第54回 秋祭り",
        "highlight_ja": "屋台が並ぶ",
        "note": "x",
        "name_en": "54th Autumn Festival",
    }
    years = [{"year": 2027, "start": "2027-10-10", "state": "expected"}]
    past = [{"year": 2026, "day": "2026-10-11", "state": "held"}]
    return event | {"basis": "registry", "occurrences": years, "past": past, "sources": sources} | more


BANNED = "https://banned.example/"
PLACES = [
    {"id": 5, "registry": "77", "name_ja": "例神社", "kind": "shrine", "address_ja": "本町1", "town_ja": "本町"},
    {"id": 9, "registry": None, "name_ja": "例神社", "kind": "shrine", "address_ja": "本町1", "town_ja": "本町"},
]


def reduced(events, known=()):
    return reduce_town({"places": PLACES, "events": events}, {"places": [], "events": list(known)}, HOSTS)


class ReduceTests(unittest.TestCase):
    def test_only_name_date_and_place_leave_the_private_catalogue(self):
        town, left_out = reduced([row(1, [CITY]), row(2, [BANNED])])
        event = town["events"][0]
        self.assertEqual((event["id"], event["name_ja"], event["highlight_ja"]), (1, "秋祭り", None))
        self.assertEqual(event["name_en"], "Autumn Festival")
        self.assertNotIn("note", event)
        self.assertEqual(left_out, ["第54回 秋祭り"])
        self.assertEqual((town["places"][0]["address_ja"], town["places"][0]["town_ja"]), (None, "本町"))

    def test_nothing_known_from_a_closed_guide_stays(self):
        dated = row(2, [CITY, BANNED], basis="past_dates")
        town, left_out = reduced([row(1, [CITY, BANNED]), dated], [row(1, [CITY, BANNED])])
        event = town["events"][0]
        self.assertEqual((event["past"], event["occurrences"][0]["state"]), ([], "uncertain"))
        self.assertEqual([item["url"] for item in event["sources"]], [CITY])
        self.assertEqual(len(left_out), 1)

    def test_one_shrine_is_one_place_and_the_address_of_the_registry_stays_out(self):
        town, _ = reduced([row(1, [CITY]), row(2, [CITY], place=9)])
        self.assertEqual([event["place"] for event in town["events"]], [5, 5])
        self.assertEqual([(place["id"], place["address_ja"]) for place in town["places"]], [(5, None)])

    def test_an_open_festival_stays_as_it_is(self):
        mine = row(1, [ARTICLE], name_ja="手で直した名")
        self.assertEqual(reduced([row(1, [ARTICLE])], [mine])[0]["events"], [mine])


if __name__ == "__main__":
    unittest.main()
