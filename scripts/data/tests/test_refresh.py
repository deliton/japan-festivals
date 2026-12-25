import argparse
import contextlib
import copy
import io
import json
import shutil
import tempfile
import unittest
from datetime import date
from pathlib import Path

import build_db
import refresh
import tree
from editions import SAMPLE
from update.calendar import Calendar
from update.following import add_following
from update.pages import PageError, Pages

from tests.festival_site import Site

SOURCES = {
    "city": {"name_ja": "市", "name_en": "City", "terms": "CC-BY-4.0", "attribution": None, "official": True},
    "guide": {"name_ja": "案内", "name_en": "Guide", "terms": "CC-BY-4.0", "attribution": None},
    "closed": {"name_ja": "新聞", "name_en": "Paper", "terms": "reserved", "attribution": None, "official": True},
}
KOMAGABAYASHI, TAISHOSUJI, NAGATA, SHINYO, MURO, MANO = 1158, 1174, 1177, 1189, 1192, 1193
HOSHI, IKEDA, MYOSENJI, CHORAKU = 1204, 1207, 1213, 1214


def page(*rows: tuple[str, str], year: int = 2027) -> str:
    cells = "".join(f"<tr><td>{name}</td><td>{when}</td></tr>" for name, when in rows)
    return f"<h1>夏祭り</h1><p>{year}年7月1日現在</p><table>{cells}</table>"


class RefreshCase(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.data = self.root / "data"
        shutil.copytree(SAMPLE / "data", self.data)
        self.site = self.enterContext(Site())
        self.site.pages["/robots.txt"] = "User-agent: *\nDisallow: /private/"
        self.calendar = Calendar(self.data)
        for event in self.calendar.events:
            event["sources"] = []
        self.calendar.save()

    def event(self, number: int) -> dict:
        return next(event for event in Calendar(self.data).events if event["id"] == number)

    def edition(self, number: int) -> dict:
        return self.event(number)["occurrences"][-1]

    def listed(self, path: str, *numbers: int, source: str = "city") -> None:
        for event in self.calendar.events:
            if event["id"] in numbers:
                event["sources"].append({"source": source, "url": self.site.url(path), "checked_on": "2026-12-25"})
        self.calendar.save()

    def look(self, today: str) -> dict:
        options = argparse.Namespace(
            today=today,
            edition="open",
            cache=self.root / "cache",
            observations=self.root / "observations.json",
            report=self.root / "report",
        )
        pages = Pages(options.cache, schemes=("http",), pause=0)
        with contextlib.redirect_stdout(io.StringIO()):
            refresh.look_command(options, Calendar(self.data), SOURCES, pages)
        self.options = options
        return tree.read_json(options.observations)

    def run_update(self, today: str) -> dict:
        self.look(today)
        with contextlib.redirect_stdout(io.StringIO()):
            refresh.apply_command(self.options, Calendar(self.data), SOURCES)
        self.pull_request = (self.root / "report" / "pull-request.md").read_text("utf-8")
        return tree.read_json(self.root / "report" / "report.json")

    def kinds(self, report: dict) -> dict[int, str]:
        return {change["event"]: change["kind"] for change in report["changes"] if change["kind"] != "next_year"}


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

        catalog, reference = build_db.load("open", self.root)
        reference["sources"] = [
            {"id": "city", **{key: SOURCES["city"][key] for key in ("name_ja", "name_en", "terms", "attribution")}}
        ]
        build_db.build(catalog, reference, self.root / "yoibi.sqlite")

    def test_only_what_is_due_is_asked_and_an_unchanged_page_is_not_sent_again(self):
        self.listed("/summer", KOMAGABAYASHI)
        self.listed("/autumn", 1359)
        self.site.pages["/summer"] = self.site.pages["/autumn"] = page(("別の祭り", "7月14日（水）"))
        self.look("2027-06-10")
        self.assertEqual((self.site.sent["/summer"], self.site.sent["/autumn"]), (1, 0))
        self.look("2027-06-11")
        self.assertEqual(self.site.sent["/summer"], 1)
        self.look("2027-06-24")
        self.assertEqual((self.site.sent["/summer"], self.site.unchanged["/summer"]), (2, 1))

    def test_the_closest_come_first_when_the_time_is_up(self):
        self.listed("/summer", TAISHOSUJI, KOMAGABAYASHI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月31日（土）"))
        minutes = iter(range(0, 6000, 20))
        pages = Pages(self.root / "cache", schemes=("http",), pause=0, clock=lambda: next(minutes) * 60)
        calendar = Calendar(self.data)
        calendar.towns = {
            path: town | {"events": [event for event in town["events"] if event["sources"]]}
            for path, town in calendar.towns.items()
        }
        given = refresh.look(calendar, SOURCES, pages, date(2027, 7, 5))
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
        days = ("7月20日（火）", "7月21日（水）", "7月22日（木）", "7月23日（金）", "7月26日（月）", "7月27日（火）")
        self.site.pages["/summer"] = page(*((names[number], day) for number, day in zip(numbers, days, strict=True)))
        self.assertEqual(self.run_update("2027-07-12")["stops"], ["many_moved"])

        later = [HOSHI, IKEDA, MYOSENJI, CHORAKU]
        self.listed("/august", *later)
        self.site.pages["/august"] = page(*((f"{names[number]} 【中止】", "8月14日（土）") for number in later))
        for number in range(5):
            self.listed(f"/gone{number}", HOSHI)
        self.assertEqual(self.run_update("2027-08-01")["stops"], ["many_failures", "many_cancelled"])


class DoubtTests(RefreshCase):
    def held(self, today: str = "2027-07-05") -> dict[int, str]:
        report = self.run_update(today)
        self.assertEqual(self.kinds(report), {})
        return {item["event"]: item["reason"] for item in report["held"]}

    def test_an_unofficial_page_changes_nothing(self):
        self.listed("/guide", TAISHOSUJI, source="guide")
        self.site.pages["/guide"] = page(("大正筋縁日", "7月31日（土）"))
        self.assertEqual(self.held(), {TAISHOSUJI: "not_official"})
        self.assertEqual(self.edition(TAISHOSUJI)["start"], "2027-07-24")

    def test_doubtful_dates_are_left_to_a_person(self):
        self.listed("/summer", KOMAGABAYASHI, TAISHOSUJI, NAGATA)
        self.listed("/other", NAGATA)
        self.site.pages["/summer"] = page(
            ("駒林神社 夏祭り", "7月15日（木）"),
            ("大正筋縁日", "10月2日（土）"),
            ("長田小学校 ふれあい夏まつり", "7月24日（土）"),
        )
        self.site.pages["/other"] = page(("長田小学校 ふれあい夏まつり", "7月25日（日）"))
        self.assertEqual(self.held(), {KOMAGABAYASHI: "fewer_days", TAISHOSUJI: "far_away", NAGATA: "pages_disagree"})

    def test_a_cancelled_festival_does_not_come_back_by_itself(self):
        self.listed("/summer", TAISHOSUJI)
        event = next(event for event in self.calendar.events if event["id"] == TAISHOSUJI)
        event["occurrences"][0] |= {"state": "cancelled", "checked_on": "2026-12-01"}
        self.calendar.save()
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）"))
        self.assertEqual(self.held(), {TAISHOSUJI: "was_cancelled"})

    def test_sources_without_an_open_licence_are_not_read(self):
        self.listed("/paper", TAISHOSUJI, source="closed")
        given = self.look("2027-07-05")
        self.assertEqual((given["observations"], self.site.sent["/paper"]), ([], 0))
        self.assertIn(TAISHOSUJI, given["without_address"])


class PageTests(RefreshCase):
    def reason(self, path: str, **options) -> str:
        pages = Pages(self.root / "cache", **({"schemes": ("http",), "pause": 0} | options))
        with self.assertRaises(PageError) as caught:
            pages.read(self.site.url(path))
        return str(caught.exception)

    def test_reasons_not_to_read(self):
        self.site.pages |= {"/private/a": "x", "/moved": 302, "/large": "x" * 3_000_001}
        self.assertEqual(self.reason("/private/a"), "robots")
        self.assertEqual(self.reason("/moved"), "moved")
        self.assertEqual(self.reason("/large"), "too_large")
        self.assertEqual(self.reason("/missing"), "http_404")
        self.assertEqual(self.reason("/", schemes=("https",)), "not_https")
        self.site.pages["/robots.txt"] = 503
        self.assertEqual(self.reason("/large"), "robots_unreadable")

    def test_one_host_is_asked_slowly(self):
        self.site.pages["/a"] = "a"
        waits: list[float] = []
        pages = Pages(self.root / "cache", schemes=("http",), clock=lambda: 10.0, sleep=waits.append)
        pages.read(self.site.url("/a"))
        self.assertEqual(waits, [1.0])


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

    def test_what_is_not_known_is_not_promised(self):
        for changes in ({"basis": "registry"}, {"stability": "unstable"}, {"edition": {"state": "cancelled"}}):
            self.assertEqual(self.following("2027-08-02", **changes)["state"], "uncertain")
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
            {"reason": "[click](https://elsewhere.example)"},
        ):
            with self.assertRaises(ValueError, msg=str(change)):
                self.check(**change)


if __name__ == "__main__":
    unittest.main()
