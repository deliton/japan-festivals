import unittest

import build_db
from twins import fireworks_twice, twins

REGISTRY = "https://www.hyogo-jinjacho.com/data/"
CITY = ("akashi-city", "https://example.jp/1")
ARTICLE = "https://ja.wikipedia.org/wiki/"


def place(number: int, town: str | None = "林二丁目", name: str = "恵比須神社") -> dict:
    return {"id": number, "name_ja": name, "municipality": "28203", "town_ja": town}


def event(number: int, *pages: tuple[str, str], name: str = "恵比須神社", at: int | None = None, day=True) -> dict:
    return {
        "id": number,
        "name_ja": name,
        "place": at or number,
        "type": "matsuri",
        "occurrences": [{"start": "2027-04-15" if day else None}],
        "past": [{"day": "2026-04-15"}],
        "sources": [{"source": source, "url": url} for source, url in pages],
    }


def found(one: dict, other: dict, towns: tuple[str | None, str | None] = ("林二丁目", "林二丁目")) -> bool:
    places = [place(1, towns[0]), place(2, towns[1], "恵比須 神社")]
    return twins({"places": places, "events": [one, other]}) == [(1, 2)]


class CatalogueTests(unittest.TestCase):
    def test_no_festival_is_in_the_catalogue_twice(self):
        catalog = build_db.load("open")[0]
        self.assertEqual((twins(catalog), fireworks_twice(catalog)), ([], []))


class TwoPlacesTests(unittest.TestCase):
    def test_one_shrine_read_on_two_sites_is_one_festival(self):
        self.assertTrue(found(event(1, ("hyogo-jinjacho", f"{REGISTRY}1.html")), event(2, CITY)))

    def test_a_town_nobody_knows_or_without_its_block_does_not_hide_it(self):
        for town in (None, "林"):
            self.assertTrue(found(event(1, CITY), event(2, CITY), towns=("林二丁目", town)))

    def test_namesakes_in_two_towns_are_two_shrines(self):
        self.assertFalse(found(event(1, CITY), event(2, CITY), towns=("林一丁目", "林二丁目")))

    def test_a_past_day_is_enough_when_the_next_one_is_not_known(self):
        self.assertTrue(found(event(1, CITY, day=False), event(2, CITY, day=False)))

    def test_two_pages_of_the_registry_are_two_shrines_and_of_a_city_are_not(self):
        for source, twice in (("hyogo-jinjacho", False), ("akashi-city", True)):
            one, other = event(1, (source, f"{REGISTRY}1.html")), event(2, (source, f"{REGISTRY}2.html"))
            self.assertEqual(found(one, other), twice)

    def test_the_same_article_counts_in_any_spelling_and_beside_a_second_one(self):
        one = event(1, ("wikipedia", f"{ARTICLE}例"), ("wikipedia", f"{ARTICLE}例2"))
        self.assertTrue(found(one, event(2, ("wikipedia", f"{ARTICLE}%E4%BE%8B"))))


class OnePlaceTests(unittest.TestCase):
    def pair(self, name: str, other: str, *moved: dict) -> bool:
        one = event(1, CITY, name=f"恵比須神社 {name}")
        return found(one, event(2, CITY, name=f"恵比須神社 {other}", at=1) | dict(*moved))

    def test_one_rite_in_two_spellings_is_found(self):
        for name, other in (("節分祭", "節分まつり"), ("秋祭", "秋季大祭"), ("盆踊り", "盆おどり"), ("例祭", "祭り")):
            self.assertTrue(self.pair(name, other), other)

    def test_two_rites_that_meet_on_one_day_stay(self):
        for name, other in (("節分祭", "初午祭"), ("春木だんじり祭", "例祭")):
            self.assertFalse(self.pair(name, other), other)

    def test_a_first_day_written_one_day_later_is_the_same(self):
        self.assertTrue(self.pair("秋祭", "秋祭り", {"past": [{"day": "2026-04-16"}]}))

    def test_two_that_meet_in_one_year_and_not_in_another_stay(self):
        self.assertFalse(self.pair("秋祭", "秋祭り", {"past": [{"day": "2026-04-20"}]}))

    def test_a_school_and_its_grounds_are_one_place(self):
        names = ("林小学校", "林小学校グラウンド")
        places = [place(number, name=name) for number, name in enumerate(names, start=1)]
        events = [event(number, CITY, name="盆踊り") for number in (1, 2)]
        self.assertEqual(twins({"places": places, "events": events}), [(1, 2)])


class FireworksTests(unittest.TestCase):
    def test_one_display_seen_from_two_cities_is_one(self):
        shows = [event(number, CITY, name="猪名川花火大会") | {"type": "fireworks"} for number in (1, 2)]
        self.assertEqual(fireworks_twice({"places": [], "events": shows}), [(1, 2)])


if __name__ == "__main__":
    unittest.main()
