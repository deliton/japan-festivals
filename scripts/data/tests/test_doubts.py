import unittest
from email.message import Message
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from update.calendar import Calendar
from update.pages import PageError, Pages, html_of

from tests.refresh_case import KOMAGABAYASHI, MINATO, NAGATA, TAISHOSUJI, RefreshCase, page


class DoubtTests(RefreshCase):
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
        self.assertEqual(self.held("2027-07-15"), {})
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）延期"))
        self.assertEqual(self.held("2027-07-22"), {TAISHOSUJI: "postponed"})

    def look_at(self, number: int, day: str) -> None:
        calendar = Calendar(self.data)
        event = next(event for event in calendar.events if event["id"] == number)
        event["occurrences"][0]["checked_on"] = day
        calendar.save()

    def test_an_answer_never_hides_a_new_notice(self):
        self.listed("/summer", TAISHOSUJI)
        plain = "<h1>大正筋縁日</h1><p>2027年7月24日(土)</p>"
        self.site.pages["/summer"] = f"{plain}<p>昨年は中止となりましたが、今年は開催します。</p>"
        self.assertEqual(self.held("2027-06-10"), {TAISHOSUJI: "cancelled"})
        self.look_at(TAISHOSUJI, "2027-06-11")
        self.assertEqual(self.held("2027-07-12"), {})
        self.site.pages["/summer"] = f"{plain}<p>台風のため中止となりました。</p>"
        self.assertEqual(self.held("2027-07-22"), {TAISHOSUJI: "cancelled"})

    def test_an_answer_never_hides_a_new_date(self):
        self.listed("/summer", TAISHOSUJI)
        words = "<h1>大正筋縁日</h1><p>2027年7月{}日(土)</p><p>昨年は中止となりましたが、今年は開催します。</p>"
        self.site.pages["/summer"] = words.format(24)
        self.held("2027-07-05")
        self.look_at(TAISHOSUJI, "2027-07-06")
        self.assertEqual(self.held("2027-07-12"), {})
        self.site.pages["/summer"] = words.format(31)
        self.assertEqual(self.held("2027-07-19"), {TAISHOSUJI: "cancelled"})

    def test_a_failed_page_does_not_bring_an_answered_question_back(self):
        self.listed("/summer", TAISHOSUJI)
        self.listed("/other", TAISHOSUJI)
        doubtful = "<h1>大正筋縁日</h1><p>2027年7月24日(土)</p><p>中止を検討中</p>"
        self.site.pages |= {"/summer": doubtful, "/other": doubtful}
        self.assertEqual(self.held("2027-06-14"), {TAISHOSUJI: "cancelled"})
        self.look_at(TAISHOSUJI, "2027-06-15")
        self.site.pages["/other"] = 503
        self.held("2027-07-05")
        self.site.pages["/other"] = doubtful
        self.assertEqual(self.held("2027-07-12"), {})

    def test_a_page_that_always_fails_does_not_repeat_the_question(self):
        self.listed("/summer", TAISHOSUJI)
        self.listed("/gone", TAISHOSUJI)
        self.site.pages["/summer"] = "<h1>大正筋縁日</h1><p>2027年7月24日(土)</p><p>中止を検討中</p>"
        self.assertEqual(self.held("2027-07-05"), {TAISHOSUJI: "cancelled"})
        self.look_at(TAISHOSUJI, "2027-07-06")
        self.assertEqual(self.held("2027-07-12"), {})
        self.assertEqual(self.held("2027-07-19"), {})

    def test_a_merge_while_a_page_failed_is_no_answer(self):
        self.listed("/city", TAISHOSUJI)
        self.listed("/guide", TAISHOSUJI, source="guide")
        plain = "<h1>大正筋縁日</h1><p>2027年7月24日(土)</p>"
        self.site.pages |= {"/city": plain, "/guide": f"{plain}<p>中止を検討中</p>"}
        self.assertEqual(self.held("2027-07-05"), {TAISHOSUJI: "cancelled"})
        self.site.pages["/guide"] = 503
        self.assertEqual(self.kinds(self.run_update("2027-07-08")), {TAISHOSUJI: "confirmed"})
        self.site.pages["/guide"] = f"{plain}<p>中止を検討中</p>"
        self.assertEqual(self.held("2027-07-15"), {TAISHOSUJI: "cancelled"})

    def test_a_quiet_run_with_a_failed_page_keeps_the_answer(self):
        self.listed("/city", TAISHOSUJI)
        self.listed("/guide", TAISHOSUJI, source="guide")
        doubtful = "<h1>大正筋縁日</h1><p>2027年7月24日(土)</p><p>中止を検討中</p>"
        self.site.pages |= {"/city": "<h1>別の祭り</h1>", "/guide": doubtful}
        self.assertEqual(self.held("2027-06-14"), {TAISHOSUJI: "cancelled"})
        self.look_at(TAISHOSUJI, "2027-06-15")
        self.site.pages["/guide"] = 503
        self.assertEqual(self.held("2027-07-05"), {})
        self.site.pages["/guide"] = doubtful
        self.assertEqual(self.held("2027-07-12"), {})

    def test_a_run_by_hand_on_the_day_of_the_catalogue_answers_nothing(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月31日（土）"))
        for today, everything in (("2026-12-25", True), ("2026-12-28", False), ("2027-07-05", False)):
            report = self.run_update(today, everything)
            self.assertEqual(self.kinds(report), {TAISHOSUJI: "moved"}, today)
            self.calendar.save()

    def test_a_date_without_a_proven_year_is_told(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = "<h1>大正筋縁日</h1><p>7月31日</p>"
        self.assertEqual(self.held("2027-07-05"), {})
        self.assertIn("with a date whose year nothing proves: 1 festivals", self.pull_request)

    def test_a_quiet_run_is_not_an_answer(self):
        self.listed("/summer", TAISHOSUJI)
        doubtful = "<h1>大正筋縁日</h1><p>2027年7月24日(土)</p><p>中止を検討中</p>"
        self.site.pages["/summer"] = doubtful
        self.assertEqual(self.held("2027-07-05"), {TAISHOSUJI: "cancelled"})
        self.site.pages["/summer"] = "<h1>別の祭り</h1>"
        self.assertEqual(self.held("2027-07-08"), {})
        self.site.pages["/summer"] = doubtful
        self.assertEqual(self.held("2027-07-15"), {TAISHOSUJI: "cancelled"})

    def test_a_change_that_was_refused_does_not_come_back(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月31日（土）"))
        before = Calendar(self.data)
        self.assertEqual(self.kinds(self.run_update("2027-07-05")), {TAISHOSUJI: "moved"})
        self.assertIn("compare it with the table", self.pull_request)
        before.save()
        self.look_at(TAISHOSUJI, "2027-07-06")
        self.assertEqual(self.held("2027-07-15"), {})
        self.site.pages["/summer"] = page(("大正筋縁日", "8月7日（土）"))
        self.assertEqual(self.kinds(self.run_update("2027-07-22")), {TAISHOSUJI: "moved"})

    def test_a_date_that_replaces_a_confirmed_one_is_a_question(self):
        self.listed("/summer", TAISHOSUJI)
        event = next(event for event in self.calendar.events if event["id"] == TAISHOSUJI)
        event["occurrences"][0]["state"] = "confirmed"
        self.calendar.save()
        moved = "<p>変更前 2027年7月24日(土)</p><p>変更後 2027年7月31日(土)</p>"
        self.site.pages["/summer"] = f"<h1>大正筋縁日</h1>{moved}"
        self.assertEqual(self.held("2027-07-12"), {TAISHOSUJI: "changed"})

    def test_the_date_we_expect_counts_beside_a_label_with_another(self):
        self.listed("/summer", TAISHOSUJI)
        briefing = "<p>説明会</p><p>日時：2027年7月18日(日)14時</p>"
        self.site.pages["/summer"] = f"<h1>大正筋縁日</h1><p>2027年7月24日(土)に開催します。</p>{briefing}"
        self.assertEqual(self.held("2027-07-12"), {TAISHOSUJI: "another_date"})

    def test_what_does_not_tell_whose_it_is_is_counted_and_not_asked(self):
        self.listed("/summer", TAISHOSUJI)
        several = "<p>日時：2027年7月17日(土)</p><p>日時：2027年7月31日(土)</p>"
        self.site.pages["/summer"] = f"<h1>大正筋縁日</h1>{several}"
        self.assertEqual(self.held("2027-07-12"), {})
        self.assertIn("do not tell which festival they mean: 1 festivals", self.pull_request)

    def test_a_word_far_ahead_is_asked_when_the_festival_is_closer(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）中止または延期"))
        self.assertEqual(self.held("2027-04-01"), {})
        self.assertIn("more than 90 days ahead: 1 festivals", self.pull_request)
        self.assertEqual(self.held("2027-07-12"), {TAISHOSUJI: "cancelled"})

    def test_a_page_that_is_gone_for_good_is_counted_and_not_listed(self):
        self.listed("/gone", TAISHOSUJI)
        self.assertEqual(self.held("2027-07-12"), {})
        self.assertIn("With a page that this reader cannot open", self.pull_request)
        self.assertNotIn("Not read (http_404)", self.pull_request)

    def test_a_festival_known_as_cancelled_is_not_asked_again(self):
        self.listed("/summer", TAISHOSUJI)
        event = next(event for event in self.calendar.events if event["id"] == TAISHOSUJI)
        event["occurrences"][0]["state"] = "cancelled"
        self.calendar.save()
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）中止または延期"))
        self.assertEqual(self.held("2027-07-12"), {})

    def test_the_day_of_the_last_look_is_written_once_a_week(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("大正筋縁日", "7月24日（土）"))
        for today, written in (
            ("2027-07-10", "2027-07-10"),
            ("2027-07-13", "2027-07-10"),
            ("2027-07-17", "2027-07-17"),
        ):
            self.run_update(today)
            self.assertEqual(self.edition(TAISHOSUJI)["checked_on"], written)
        self.assertEqual(self.site.sent["/summer"], 3)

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

    def test_no_copy_is_kept_of_a_page_without_an_open_licence(self):
        self.listed("/shrine", TAISHOSUJI, source="shrine")
        self.listed("/city", KOMAGABAYASHI)
        self.site.pages["/shrine"] = page(("大正筋縁日", "7月24日（土）屋台多数"))
        self.site.pages["/city"] = page(("駒林神社 夏祭り", "未定 市の言葉"))
        self.assertEqual(self.kinds(self.run_update("2027-07-05")), {TAISHOSUJI: "confirmed"})
        written = "".join(path.read_text("utf-8") for path in self.root.rglob("*") if path.is_file())
        self.assertIn("市の言葉", written)
        self.assertNotIn("屋台多数", written)

    def test_sources_that_forbid_it_are_not_read(self):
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
        self.assertEqual(self.reason("/祭り"), "http_404")
        self.assertEqual(self.reason("/", schemes=("https",)), "not_https")
        self.site.pages["/robots.txt"] = 503
        self.assertEqual(self.reason("/large"), "robots_unreadable")

    def test_the_rules_of_a_site_are_asked_twice_when_it_does_not_answer(self):
        rules = (b"User-agent: *\nDisallow: /private/", Message())
        for answers, said in (
            ([URLError("slow"), rules], "robots"),
            ([URLError("slow"), URLError("slow")], "robots_unreadable"),
            ([HTTPError("", 404, "", Message(), None), (b"", Message())], "not_a_page"),
        ):
            pages = Pages(self.root / "cache", schemes=("http",), pause=0)
            with patch.object(pages, "ask", side_effect=answers), self.assertRaises(PageError) as caught:
                pages.read("http://example.com/private/a")
            self.assertEqual(str(caught.exception), said)

    def test_old_names_of_character_sets(self):
        for named, written in (("x-sjis", "cp932"), ("Shift_JIS", "cp932"), ("x-euc-jp", "euc_jp")):
            headers = Message()
            headers["Content-Type"] = "text/html"
            content = f'<meta charset="{named}">①祭り' if written == "cp932" else f'<meta charset="{named}">祭り'
            self.assertTrue(html_of(content.encode(written), headers).endswith("祭り"), named)

    def test_one_host_is_asked_slowly(self):
        self.site.pages["/a"] = "a"
        waits: list[float] = []
        pages = Pages(self.root / "cache", schemes=("http",), clock=lambda: 10.0, sleep=waits.append)
        pages.read(self.site.url("/a"))
        self.assertEqual(waits, [1.0])


if __name__ == "__main__":
    unittest.main()
