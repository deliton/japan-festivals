import copy
import unittest

from permissions import PAGE, REGISTER, SOURCES, errors, page
from region import read

OWNER = {
    "name_ja": "例市",
    "name_en": "Example City",
    "group": "photos",
    "reason": "Reproduction needs permission",
    "sources": ["example"],
    "want": "Photos.",
    "examples": [{"name": "祭り", "url": "https://example.jp/matsuri"}],
    "why": "Photos may not be copied.",
    "rule_url": "https://example.jp/rule",
    "read_on": "2026-12-25",
    "ask": "Form",
    "ask_url": "https://example.jp/form",
    "shown": "facts",
    "festivals": 3,
    "state": "not_contacted",
    "state_on": None,
}
GROUPS = {"photos": {"title": "Photos", "note": "First."}, "towns": {"title": "Towns", "note": "Second."}}
SOURCE = {"example": {"use": "facts_only"}, "open-city": {"use": "open"}, "other": {"use": "facts_only"}}


def register(**changes):
    owner = copy.deepcopy(OWNER) | changes
    return {"introduction": ["Words."], "groups": GROUPS, "owners": [owner]}


class PermissionsTest(unittest.TestCase):
    def test_a_complete_owner_has_no_errors(self):
        self.assertEqual(errors(register(), SOURCE), [])

    def test_every_closed_source_has_an_owner(self):
        closed = SOURCE | {"another": {"use": "not_allowed"}}
        self.assertEqual(errors(register(), closed), ["another of data/sources.json has no owner here"])
        self.assertEqual(errors(register(sources=["example", "x"]), SOURCE), ["x is not in data/sources.json"])

    def test_wrong_values_are_named(self):
        wrong = {
            "group": "cities",
            "state": "maybe",
            "shown": "all",
            "rule_url": None,
            "ask_url": "someone at example.jp",
        }
        for key, value in wrong.items():
            with self.subTest(key=key):
                self.assertEqual(len(errors(register(**{key: value}), SOURCE)), 1)
        self.assertEqual(
            errors(register(state="asked"), SOURCE),
            ["Example City: asked, granted and refused need their day, and the other states have none"],
        )

    def test_empty_words_and_broken_days_are_named(self):
        for change in (
            {"want": " "},
            {"reason": "a | b"},
            {"ask": "someone@example.jp"},
            {"festivals": "many"},
            {"festivals": -1},
            {"read_on": "25 December"},
            {"state_on": "2027-01-01"},
            {"state": "refused", "state_on": "2027-13-01"},
        ):
            with self.subTest(change=change):
                self.assertEqual(len(errors(register(**change), SOURCE)), 1)

    def test_what_is_shown_follows_the_use_of_the_source(self):
        closed = SOURCE | {"example": {"use": "not_allowed"}}
        message = "Example City: example is not_allowed, so shown cannot be facts"
        self.assertEqual(errors(register(), closed), [message])
        self.assertEqual(errors(register(shown="nothing"), closed), [])
        self.assertEqual(len(errors(register(shown="photos"), SOURCE)), 1)
        self.assertEqual(
            errors(register(shown="photos"), {"example": SOURCE["example"] | {"photos": {"credit": "x"}}}), []
        )
        self.assertEqual(errors(register(shown="photos", state="granted", state_on="2027-03-02"), SOURCE), [])

    def test_an_owner_and_a_source_are_there_once(self):
        twice = register()
        twice["owners"].append(copy.deepcopy(OWNER))
        self.assertEqual(errors(twice, SOURCE), ["example is here more than once", "例市 is here more than once"])

    def test_a_missing_field_is_named(self):
        incomplete = register()
        del incomplete["owners"][0]["want"]
        self.assertEqual(errors(incomplete, SOURCE), ["Example City: want is missing"])

    def test_the_page_tells_the_rule_the_day_and_the_state(self):
        text = page(register(state="granted", state_on="2027-03-02"))
        self.assertIn("Granted on 2 March 2027", text)
        self.assertIn("([page read](https://example.jp/rule) on 25 December 2026)", text)
        self.assertIn("| 1 | 例市 · Example City | Reproduction needs permission | 3 |", text)

    def test_owners_follow_the_order_of_the_groups(self):
        both = register(group="towns")
        both["owners"].append(copy.deepcopy(OWNER) | {"name_en": "First City"})
        text = page(both)
        self.assertLess(text.index("First City"), text.index("Example City"))

    def test_a_rule_that_was_not_read_gets_no_day(self):
        self.assertNotIn("page read", page(register(read_on=None)))

    def test_the_register_of_the_repository_is_right_and_its_page_is_current(self):
        found = read(REGISTER)
        self.assertEqual(errors(found, read(SOURCES)), [])
        self.assertEqual(PAGE.read_text("utf-8"), page(found))


if __name__ == "__main__":
    unittest.main()
