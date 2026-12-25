import copy
import unittest

import build_db
import tree
from closed import refuse_closed
from editions import SAMPLE


class ClosedSourceTests(unittest.TestCase):
    def setUp(self):
        self.catalog, _ = build_db.load("open", SAMPLE)
        self.sources = tree.read_json(SAMPLE / "data" / "sources.json")

    def refuse(self, source: str, place: dict | None = None, **change: object) -> None:
        catalog = copy.deepcopy(self.catalog)
        event = catalog["events"][0]
        event |= {"highlight_ja": None, "facts": [], "sources": [event["sources"][0] | {"source": source}]} | change
        next(item for item in catalog["places"] if item["id"] == event["place"]).update(place or {"registry": None})
        refuse_closed(catalog, self.sources)

    def test_name_date_and_place_are_enough(self):
        self.refuse("hyogo-jinjacho")

    def test_nothing_else_of_a_page_without_an_open_licence(self):
        fact = {"key": "stalls", "ja": "屋台", "en": None, "source": "hyogo-jinjacho"}
        with self.assertRaisesRegex(ValueError, "words of the page"):
            self.refuse("hyogo-jinjacho", highlight_ja="言葉")
        with self.assertRaisesRegex(ValueError, "a fact from a source"):
            self.refuse("kobe-city", facts=[fact])
        with self.assertRaisesRegex(ValueError, "a registry number"):
            self.refuse("hyogo-jinjacho", place={"registry": 1})

    def test_nothing_at_all_from_a_source_that_forbids_it(self):
        with self.assertRaisesRegex(ValueError, "forbids"):
            self.refuse("walkerplus")
        with self.assertRaisesRegex(ValueError, "not in the list"):
            self.refuse("nobody")


if __name__ == "__main__":
    unittest.main()
