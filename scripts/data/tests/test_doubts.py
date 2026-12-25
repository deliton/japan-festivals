import unittest

from update.calendar import Calendar
from update.pages import PageError, Pages

from tests.refresh_case import KOMAGABAYASHI, MINATO, NAGATA, TAISHOSUJI, RefreshCase, page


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

    def test_dates_that_cannot_be_ours_are_left_to_a_person(self):
        self.listed("/summer", TAISHOSUJI, MINATO, NAGATA)
        self.site.pages["/summer"] = page(
            ("大正筋縁日", "7月3日（土）"),
            ("みなとHANABI", "7月24日（土）"),
            ("長田小学校 ふれあい夏まつり", "7月9日（金）～8月31日（火）"),
        )
        self.assertEqual(self.held(), {TAISHOSUJI: "already_over", MINATO: "far_away", NAGATA: "more_days"})

    def test_the_date_of_another_edition_is_not_moved_over_ours(self):
        self.listed("/summer", TAISHOSUJI)
        event = next(event for event in self.calendar.events if event["id"] == TAISHOSUJI)
        july = event["occurrences"][0]
        august = july | {"start": "2027-08-21", "end": "2027-08-21", "month": 8, "checked_on": "2026-12-25"}
        event["occurrences"] = [july | {"start": "2027-07-24", "end": "2027-07-24"}, august]
        self.calendar.save()
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）"))
        self.assertEqual(self.held("2027-08-10"), {TAISHOSUJI: "already_over"})

    def test_a_question_that_was_answered_is_not_asked_again(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）中止または延期"))
        self.assertEqual(self.held("2027-07-05"), {TAISHOSUJI: "cancelled"})
        self.assertEqual(self.held("2027-07-08"), {TAISHOSUJI: "cancelled"})
        calendar = Calendar(self.data)
        event = next(event for event in calendar.events if event["id"] == TAISHOSUJI)
        event["occurrences"][0]["checked_on"] = "2027-07-09"
        calendar.save()
        self.assertEqual(self.held("2027-07-19"), {})
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）延期"))
        self.assertEqual(self.held("2027-07-22"), {TAISHOSUJI: "postponed"})

    def test_an_official_page_that_failed_keeps_the_festival_due(self):
        self.listed("/broken", TAISHOSUJI)
        self.listed("/other", TAISHOSUJI, source="guide")
        self.site.pages |= {"/broken": 500, "/other": page(("別の祭り", "7月14日（水）"))}
        self.run_update("2027-07-05")
        self.site.pages["/broken"] = page(("大正筋縁日", "7月31日（土）"))
        self.assertEqual(self.kinds(self.run_update("2027-07-08")), {TAISHOSUJI: "moved"})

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
        self.site.pages["/odd"] = '<meta charset="undefined">x'
        self.assertEqual(self.reason("/private/a"), "robots")
        self.assertEqual(self.reason("/moved"), "moved")
        self.assertEqual(self.reason("/odd"), "unknown_charset")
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


if __name__ == "__main__":
    unittest.main()
