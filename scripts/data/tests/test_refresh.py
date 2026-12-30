import copy
import json
import unittest
from datetime import date

import build_db
import refresh
import tree
from update.calendar import Calendar
from update.following import add_following
from update.pages import Pages

from tests.refresh_case import (
    CHORAKU,
    HOSHI,
    IKEDA,
    KOMAGABAYASHI,
    MANO,
    MURO,
    MYOSENJI,
    NAGATA,
    SHINYO,
    SOURCES,
    TAISHOSUJI,
    RefreshCase,
    page,
)


class WholeUpdateTests(RefreshCase):
    def test_a_failed_source_a_cancelled_festival_and_a_moved_date(self):
        self.listed("/summer", KOMAGABAYASHI, TAISHOSUJI, SHINYO)
        self.listed("/broken", NAGATA)
        self.site.pages["/summer"] = page(
            ("駒林神社 夏祭り", "7月14日（水）・15日（木）"),
            ("大正筋縁日", "7月31日（土）"),
            ("真陽盆おどり大会 【中止】", "8月1日（日）"),
        )
        self.site.pages["/broken"] = 500
        before = self.event(NAGATA)
        report = self.run_update("2027-07-05")

        self.assertEqual(self.kinds(report), {KOMAGABAYASHI: "confirmed", TAISHOSUJI: "moved", SHINYO: "cancelled"})
        self.assertEqual(self.edition(TAISHOSUJI)["start"], "2027-07-31")
        self.assertEqual(self.edition(TAISHOSUJI)["state"], "confirmed")
        self.assertEqual(self.event(TAISHOSUJI)["stability"], "unstable")
        self.assertEqual(self.event(KOMAGABAYASHI)["stability"], "matched_recent_year")
        self.assertEqual(self.edition(SHINYO)["state"], "cancelled")
        self.assertEqual(self.event(NAGATA), before)
        self.assertEqual(report["failed"], {self.site.url("/broken"): "http_500"})
        self.assertEqual((report["held"], report["stops"]), ([], []))
        self.assertIn(
            "大正筋縁日 (1174) | date changed | 2027-07-24 (expected) | 2027-07-31 (confirmed)", self.pull_request
        )
        self.assertIn("Not read (http_500)", self.pull_request)

        tree.write_json(self.data / "sources.json", SOURCES)
        build_db.build(*build_db.load("open", self.root), self.root / "yoibi.sqlite")

    def test_every_page_by_hand(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月31日（土）"))
        self.assertEqual(self.look("2026-12-25")["observations"], [])
        [seen] = self.look("2026-12-25", everything=True)["observations"]
        self.assertEqual((seen["status"], seen["start"]), ("found", "2027-07-31"))

    def test_only_what_is_due_is_asked_and_an_unchanged_page_is_not_sent_again(self):
        self.listed("/summer", KOMAGABAYASHI)
        self.listed("/autumn", 1359)
        self.site.pages["/summer"] = self.site.pages["/autumn"] = page(("別の祭り", "7月14日（水）"))
        self.look("2027-06-10")
        self.assertEqual((self.site.sent["/summer"], self.site.sent["/autumn"]), (1, 1))
        self.look("2027-06-11")
        self.assertEqual(self.site.sent["/summer"], 1)
        self.look("2027-06-24")
        self.assertEqual(self.site.sent["/autumn"], 1)
        self.assertEqual((self.site.sent["/summer"], self.site.unchanged["/summer"]), (2, 1))

    def test_the_closest_come_first_when_the_time_is_up(self):
        self.listed("/later", TAISHOSUJI)
        self.listed("/sooner", KOMAGABAYASHI)
        self.site.pages["/later"] = self.site.pages["/sooner"] = page(("大正筋縁日", "7月31日（土）"))
        minutes = iter(range(0, 6000, 20))
        pages = Pages(self.root / "cache", schemes=("http",), pause=0, clock=lambda: next(minutes) * 60)
        calendar = Calendar(self.data)
        calendar.towns = {
            path: town | {"events": [event for event in town["events"] if event["sources"]]}
            for path, town in calendar.towns.items()
        }
        given = refresh.look(calendar, SOURCES, pages, date(2027, 7, 5), set())
        self.assertEqual([item["event"] for item in given["observations"]], [KOMAGABAYASHI])
        self.assertEqual(given["waiting"], [TAISHOSUJI])

    def test_a_change_waits_until_it_is_merged(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月31日（土）"))
        first = self.look("2027-07-05")["observations"]
        again = self.look("2027-07-08")["observations"]
        self.assertEqual(first, again)
        self.assertEqual(self.site.unchanged["/summer"], 1)

    def test_a_change_that_looks_wrong_stops(self):
        numbers = (TAISHOSUJI, NAGATA, SHINYO, MURO)
        self.listed("/summer", *numbers)
        names = {event["id"]: event["name_ja"] for event in self.calendar.events}
        self.site.pages["/summer"] = page(*((names[number], "8月14日（土）") for number in numbers))
        report = self.run_update("2027-07-12")
        self.assertEqual(report["stops"], ["same_date"])
        self.assertIn("**Stopped: One page gave the same new date to several festivals.**", self.pull_request)

    def test_many_moves_cancellations_and_failures_stop(self):
        numbers = [KOMAGABAYASHI, TAISHOSUJI, NAGATA, SHINYO, MURO, MANO]
        names = {event["id"]: event["name_ja"] for event in self.calendar.events}
        self.listed("/summer", *numbers)
        days = (
            "7月20日（火）・21日（水）",
            "7月21日（水）",
            "7月22日（木）",
            "7月23日（金）",
            "7月26日（月）",
            "7月27日（火）",
        )
        self.site.pages["/summer"] = page(*((names[number], day) for number, day in zip(numbers, days, strict=True)))
        self.assertEqual(self.run_update("2027-07-12")["stops"], ["many_moved"])

        later = [HOSHI, IKEDA, MYOSENJI, CHORAKU]
        self.listed("/august", *later)
        self.site.pages["/august"] = page(*((f"{names[number]} 【中止】", "8月14日（土）") for number in later))
        for number in range(5):
            self.listed(f"/gone{number}", HOSHI)
        self.assertEqual(self.run_update("2027-08-01")["stops"], ["many_failures", "many_cancelled"])


class FollowingTests(unittest.TestCase):
    def following(self, today: str, **changes) -> dict:
        edition = {"year": 2027, "start": "2027-08-01", "end": "2027-08-01", "month": 8, "state": "confirmed"}
        edition |= {"alternative_start": None, "alternative_end": None, "checked_on": "2027-07-30"}
        event = {"id": 1, "rule": "S:8:1", "every_years": 1, "basis": "two_sources", "stability": "unchecked"}
        event |= {"occurrences": [edition | changes.pop("edition", {})]} | changes
        add_following([event], date.fromisoformat(today))
        return event["occurrences"][-1]

    def test_the_next_edition_comes_from_the_rule_when_the_last_is_over(self):
        self.assertEqual(self.following("2027-08-01")["year"], 2027)
        following = self.following("2027-08-02")
        self.assertEqual((following["start"], following["state"]), ("2028-08-06", "expected"))
        self.assertEqual(following["checked_on"], "2027-07-30")
        self.assertEqual(self.following("2027-08-02", every_years=2)["year"], 2029)
        self.assertEqual(self.following("2029-09-01")["start"], "2030-08-04")
        self.assertEqual(self.following("2028-08-02", rule="F:2:29")["state"], "month_only")

    def test_what_is_not_known_is_not_promised(self):
        for changes in ({"basis": "registry"}, {"stability": "unstable"}, {"edition": {"state": "cancelled"}}):
            self.assertEqual(self.following("2027-08-02", **changes)["state"], "uncertain")
        postponed = {"start": "2027-10-16", "end": "2027-10-16", "month": 10}
        following = self.following("2027-10-17", rule="M:8", edition=postponed)
        self.assertEqual((following["state"], following["year"], following["month"]), ("month_only", 2028, 8))
        into_the_next_year = {"start": "2027-01-16", "end": "2027-01-16", "month": 1}
        for rule, start in (("M:10", None), ("F:10:9", "2027-10-09")):
            following = self.following("2027-01-17", rule=rule, edition=into_the_next_year)
            self.assertEqual((following["year"], following["month"], following["start"]), (2027, 10, start))
        following = self.following("2027-08-02", rule=None)
        self.assertEqual((following["state"], following["start"], following["month"]), ("month_only", None, 8))


class ObservationTests(unittest.TestCase):
    KNOWN = {1: {"https://city.example/a"}}
    FINE = {
        "event": 1,
        "url": "https://city.example/a",
        "status": "found",
        "start": "2027-08-01",
        "end": "2027-08-01",
        "reason": "",
        "digest": "",
    }

    def check(self, **change) -> dict:
        given = {"today": "2027-07-01", "observations": [copy.deepcopy(self.FINE) | change]}
        return refresh.observations.checked(json.loads(json.dumps(given)), self.KNOWN)

    def test_only_what_the_catalogue_knows_passes(self):
        self.assertEqual(len(self.check()["observations"]), 1)
        for change in (
            {"event": 2},
            {"url": "https://city.example/b"},
            {"status": "sure"},
            {"start": "2027-08-02"},
            {"start": None},
            {"end": "soon"},
            {"digest": "a b"},
            {"reason": "[click](https://elsewhere.example)"},
        ):
            with self.assertRaises(ValueError, msg=str(change)):
                self.check(**change)


if __name__ == "__main__":
    unittest.main()
