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
    def test_two_rites_of_one_day_stay_and_two_names_of_one_do_not(self):
        for other, twice in (("恵比須神社 初午祭", False), ("節分祭", True), ("恵比須神社 節分まつり", True)):
            pair = event(1, CITY, name="恵比須神社 節分祭"), event(2, CITY, name=other, at=1)
            self.assertEqual(found(*pair), twice, other)


class FireworksTests(unittest.TestCase):
    def test_one_display_seen_from_two_cities_is_one(self):
        shows = [event(number, CITY, name="猪名川花火大会") | {"type": "fireworks"} for number in (1, 2)]
        self.assertEqual(fireworks_twice({"places": [], "events": shows}), [(1, 2)])


if __name__ == "__main__":
    unittest.main()
