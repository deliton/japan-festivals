import threading
import unittest
from datetime import date

import tree
from update import health
from update.calendar import Calendar
from update.gather import by_site, gather
from update.look import due_now
from update.pages import Pages

from tests.festival_site import Site
from tests.refresh_case import KOMAGABAYASHI, NAGATA, TAISHOSUJI, RefreshCase, page


class GatherTests(RefreshCase):
    def pages(self, **options) -> Pages:
        return Pages(self.root / "cache", schemes=("http",), **({"pause": 0} | options))

    def test_every_site_keeps_its_own_order(self):
        urls = ["https://a.jp/1", "https://b.jp/1", "https://a.jp/2", "https://a.jp/1"]
        self.assertEqual(by_site(urls), [["https://a.jp/1", "https://a.jp/2"], ["https://b.jp/1"]])

    def test_a_slow_site_does_not_hold_the_others(self):
        other = self.enterContext(Site())
        other.pages |= {"/robots.txt": "User-agent: *", "/b": "<p>b</p>"}
        self.site.pages["/a"] = "<p>a</p>"
        meeting = threading.Barrier(2, timeout=5)
        self.site.before = other.before = lambda path: meeting.wait() if path in {"/a", "/b"} else None
        gathered = gather(self.pages(), [self.site.url("/a"), other.url("/b")], set())
        self.assertEqual({url[-2:]: lines[0].text for url, lines in gathered.pages.items()}, {"/a": "a", "/b": "b"})
        self.assertEqual(gathered.sites, 2)

    def test_a_site_that_asks_for_a_longer_pause_gets_it(self):
        self.site.pages |= {"/robots.txt": "User-agent: *\nCrawl-delay: 4", "/a": "<p>a</p>", "/b": "<p>b</p>"}
        waits: list[float] = []
        pages = self.pages(pause=1.0, clock=lambda: 100.0, sleep=waits.append)
        gather(pages, [self.site.url("/a"), self.site.url("/b")], set())
        self.assertEqual(waits, [4.0, 4.0])

    def test_a_file_that_is_no_page_is_not_even_asked(self):
        url = self.site.url("/list.PDF")
        self.assertEqual(gather(self.pages(), [url], set()).pages, {url: "not_a_page"})
        self.assertEqual(self.site.sent["/list.PDF"], 0)


class TurnTests(RefreshCase):
    def test_a_ranked_festival_comes_first_and_is_looked_at_every_day(self):
        tree.write_json(self.data / "tiers.json", {"festivals": {str(NAGATA): {"lists": ["a"], "heritage": {}}}})
        calendar = Calendar(self.data)
        for event in calendar.events:
            for edition in event["occurrences"]:
                edition["checked_on"] = "2027-07-11"
        due = [event["id"] for event in due_now(calendar, {}, date(2027, 7, 12), set())]
        self.assertEqual(due, [NAGATA])
        self.assertEqual(due_now(calendar, {str(NAGATA): "2027-07-12"}, date(2027, 7, 12), set()), [])
        later = [event["id"] for event in due_now(calendar, {}, date(2027, 7, 14), set())]
        self.assertLess(later.index(KOMAGABAYASHI), later.index(TAISHOSUJI))
        self.assertLess(later.index(NAGATA), later.index(TAISHOSUJI))

    def test_a_page_that_is_gone_is_not_asked_every_day(self):
        self.listed("/gone", TAISHOSUJI)
        self.look("2027-07-05")
        self.look("2027-07-06")
        self.assertEqual(self.site.sent["/gone"], 1)
        self.look("2027-07-08")
        self.look("2027-07-17")
        self.assertEqual(self.site.sent["/gone"], 2)


class HealthTests(RefreshCase):
    def alarms(self, today: str) -> tuple[list[str], dict[str, int]]:
        given = self.look(today)
        calendar = Calendar(self.data)
        urls = {event["id"]: [source["url"] for source in event["sources"]] for event in calendar.events}
        fresh = health.freshness(calendar.events, given, urls, date.fromisoformat(today))
        return health.alarms(given, fresh), fresh

    def test_a_run_that_reads_nothing_is_an_alarm(self):
        self.listed("/broken", TAISHOSUJI, NAGATA)
        self.site.pages["/broken"] = 500
        self.assertEqual(self.alarms("2027-07-14")[0], ["nothing_read", "not_fresh"])
        self.site.pages["/broken"] = page(("別の祭り", "7月14日（水）"))
        self.assertEqual(self.alarms("2027-07-14"), ([], {"near": 2, "fresh": 2, "closed": 0}))
        self.assertEqual(self.alarms("2027-07-14"), ([], {"near": 2, "fresh": 2, "closed": 0}))

    def test_a_page_that_failed_was_not_read_and_one_gone_for_good_cannot_be(self):
        self.listed("/broken", TAISHOSUJI)
        self.listed("/gone", NAGATA)
        self.listed("/fine", KOMAGABAYASHI)
        self.site.pages |= {"/broken": 503, "/fine": page(("別の祭り", "7月14日（水）"))}
        self.assertEqual(self.alarms("2027-07-14"), (["not_fresh"], {"near": 2, "fresh": 1, "closed": 1}))

    def test_festivals_left_behind_are_an_alarm(self):
        self.listed("/summer", TAISHOSUJI)
        given = {"observations": [], "waiting": [TAISHOSUJI], "looked": {}}
        calendar, today = Calendar(self.data), date(2027, 7, 14)
        urls = {event["id"]: [source["url"] for source in event["sources"]] for event in calendar.events}
        fresh = health.freshness(calendar.events, given, urls, today)
        self.assertEqual(health.alarms(given, fresh), ["left_waiting", "not_fresh"])

    def test_the_numbers_of_a_reading(self):
        self.listed("/summer", TAISHOSUJI)
        self.listed("/gone", NAGATA)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）"))
        self.look("2027-07-12")
        told = (self.root / "report" / "reading.md").read_text("utf-8")
        self.assertIn("2 festivals on 2 pages of 1 sites", told)
        self.assertIn("| http_404 | 1 |", told)
        self.assertIn("| found | 1 |", told)


if __name__ == "__main__":
    unittest.main()
