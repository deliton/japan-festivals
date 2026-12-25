import copy
import unittest

import build_db
from twins import twins

REGISTRY = "https://www.hyogo-jinjacho.com/data/"


def catalog_of(*pages: tuple[str, str], towns: tuple[str | None, str | None] = ("林二丁目", "林二丁目")) -> dict:
    places = [
        {"id": number, "name_ja": name, "municipality": "28203", "town_ja": town}
        for number, name, town in zip((1, 2), ("恵比須神社", "恵比須 神社"), towns, strict=True)
    ]
    events = [
        {
            "id": place["id"],
            "place": place["id"],
            "occurrences": [{"start": "2027-04-15"}],
            "sources": [{"source": source, "url": url}],
        }
        for place, (source, url) in zip(places, pages, strict=True)
    ]
    return {"places": places, "events": events}


class TwinTests(unittest.TestCase):
    def test_no_festival_is_in_the_catalogue_twice(self):
        self.assertEqual(twins(build_db.load("open")[0]), [])

    def test_one_shrine_read_on_two_sites_is_one_festival(self):
        found = catalog_of(("hyogo-jinjacho", f"{REGISTRY}1.html"), ("akashi-city", "https://example.jp/1"))
        self.assertEqual(twins(found), [(1, 2)])

    def test_a_town_nobody_knows_does_not_hide_it(self):
        pages = ("hyogo-jinjacho", f"{REGISTRY}1.html"), ("akashi-city", "https://example.jp/1")
        self.assertEqual(twins(catalog_of(*pages, towns=("林二丁目", None))), [(1, 2)])

    def test_the_same_page_read_twice_is_one_festival(self):
        page = ("hyogo-jinjacho", f"{REGISTRY}1.html")
        self.assertEqual(twins(catalog_of(page, page)), [(1, 2)])

    def test_two_pages_of_the_same_registry_are_two_shrines(self):
        found = catalog_of(("hyogo-jinjacho", f"{REGISTRY}1.html"), ("hyogo-jinjacho", f"{REGISTRY}2.html"))
        self.assertEqual(twins(found), [])

    def test_two_pages_of_a_city_say_nothing_about_the_shrine(self):
        found = catalog_of(("akashi-city", "https://example.jp/2025"), ("akashi-city", "https://example.jp/2026"))
        self.assertEqual(twins(found), [(1, 2)])

    def test_namesakes_in_two_towns_are_two_shrines(self):
        pages = ("hyogo-jinjacho", f"{REGISTRY}1.html"), ("akashi-city", "https://example.jp/1")
        self.assertEqual(twins(catalog_of(*pages, towns=("林一丁目", "林二丁目"))), [])

    def test_two_entries_at_one_place_on_one_day_are_one_festival(self):
        found = catalog_of(
            ("a", "https://example.jp/1"), ("b", "https://example.com/1"), towns=("林一丁目", "林二丁目")
        )
        same = copy.deepcopy(found)
        same["events"][1]["place"] = 1
        self.assertEqual(twins(same), [(1, 2)])


if __name__ == "__main__":
    unittest.main()
