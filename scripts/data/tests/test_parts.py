import argparse
import contextlib
import io
import shutil
import unittest

import refresh
from update.calendar import Calendar
from update.parts import changes_of
from update.report import KINDS, capped

from tests.refresh_case import KOMAGABAYASHI, NAGATA, SOURCES, TAISHOSUJI, RefreshCase, page


class PartTests(RefreshCase):
    def setUp(self):
        super().setUp()
        self.listed("/summer", KOMAGABAYASHI, TAISHOSUJI, NAGATA)
        self.site.pages["/summer"] = page(
            ("駒林神社 夏祭り", "7月14日（水）・15日（木）"),
            ("大正筋縁日", "7月31日（土）"),
            ("長田小学校 ふれあい夏まつり", "7月24日（土）中止または延期"),
        )

    def apply(self, part: str) -> dict[int, str]:
        saved = self.root / "saved"
        shutil.rmtree(saved, ignore_errors=True)
        shutil.copytree(self.data, saved)
        with contextlib.redirect_stdout(io.StringIO()):
            refresh.apply_command(argparse.Namespace(**(vars(self.options) | {"part": part})), Calendar(saved), SOURCES)
        self.body = (self.root / "report" / "pull-request.md").read_text("utf-8")
        self.questions = (self.root / "report" / "questions.md").read_text("utf-8")
        events = {event["id"]: event for event in Calendar(saved).events}
        numbers = (KOMAGABAYASHI, TAISHOSUJI, NAGATA)
        editions = [events[number]["occurrences"][-1] for number in numbers]
        self.starts = [edition["start"] for edition in editions]
        return [edition["state"] for edition in editions]

    def test_what_is_confirmed_goes_alone(self):
        self.look("2027-07-12")
        self.assertEqual(self.apply("confirmed"), ["confirmed", "expected", "expected"])
        self.assertEqual(self.starts, ["2027-07-14", "2027-07-24", "2027-07-24"])
        self.assertIn("駒林神社", self.body)
        self.assertNotIn("大正筋縁日", self.body)
        self.assertNotIn("next edition added", self.body)
        self.assertIn("1 on 2027-07-12", self.questions)
        self.assertIn("長田小学校", self.questions)

    def test_what_moved_goes_without_what_is_confirmed(self):
        self.look("2027-07-12")
        self.assertEqual(self.apply("review"), ["expected", "confirmed", "expected"])
        self.assertEqual(self.starts, ["2027-07-14", "2027-07-31", "2027-07-24"])
        self.assertIn("大正筋縁日", self.body)
        self.assertNotIn("駒林神社", self.body)
        self.assertNotIn("next edition added", self.body)

    def test_next_editions_go_without_both(self):
        self.look("2027-07-12")
        self.assertEqual(self.apply("following"), ["expected", "expected", "expected"])
        self.assertIn("next edition added", self.body)
        self.assertNotIn("駒林神社", self.body)

    def test_a_new_day_of_an_unofficial_page_is_never_a_confirmation(self):
        changes = [{"event": number, "kind": kind} for number, kind in enumerate(KINDS)]
        changes.append({"event": 0, "kind": "next_year"})
        changes.append({"event": 99, "kind": "confirmed"})
        self.assertEqual([change["event"] for change in changes_of(changes, "confirmed")], [99])

    def test_a_confirmation_that_was_taken_back_does_not_return(self):
        self.look("2027-07-12")
        with contextlib.redirect_stdout(io.StringIO()):
            refresh.apply_command(self.options, Calendar(self.data), SOURCES)
            self.assertEqual(self.edition(KOMAGABAYASHI)["state"], "confirmed")
            options = argparse.Namespace(today="2027-07-13", events=[KOMAGABAYASHI])
            refresh.undo_command(options, Calendar(self.data))
        self.assertEqual(self.edition(KOMAGABAYASHI)["state"], "expected")
        report = self.run_update("2027-07-14")
        self.assertNotIn(KOMAGABAYASHI, self.kinds(report))
        with self.assertRaises(ValueError):
            refresh.undo_command(options, Calendar(self.data))

    def test_a_page_behind_a_change_that_failed_is_told(self):
        self.assertEqual(self.look("2027-07-12")["missed"], [])
        self.site.pages["/summer"] = 503
        self.assertEqual(self.look("2027-07-13")["missed"], [KOMAGABAYASHI, TAISHOSUJI, NAGATA])
        self.apply("review")
        for text in (self.body, self.questions):
            self.assertIn(f"({TAISHOSUJI}): waits for an answer, and its page could not be read", text)
        self.site.pages["/summer"] = 404
        self.assertEqual(self.look("2027-07-14")["missed"], [])


class LengthTests(unittest.TestCase):
    def test_a_long_list_is_cut_and_says_so(self):
        self.assertEqual(capped(["one", "two"], "See there.", 8), ["one", "two"])
        self.assertEqual(capped(["one", "two", "three"], "See there.", 8), ["one", "two", "", "And 1 more. See there."])


if __name__ == "__main__":
    unittest.main()
