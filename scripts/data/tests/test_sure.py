import shutil
import unittest

from tests.refresh_case import TAISHOSUJI, RefreshCase, page


class SureTests(RefreshCase):
    @property
    def saved(self):
        return self.root / "saved"

    def listed(self, *words, **more):
        super().listed(*words, **more)
        shutil.rmtree(self.saved, ignore_errors=True)
        shutil.copytree(self.data, self.saved)

    def test_an_unofficial_page_changes_nothing(self):
        self.listed("/guide", TAISHOSUJI, source="guide")
        self.site.pages["/guide"] = page(("大正筋縁日", "7月31日（土）"))
        self.assertEqual(self.held(), {TAISHOSUJI: "not_official"})
        self.assertEqual(self.edition(TAISHOSUJI)["start"], "2027-07-24")

    def test_an_unofficial_page_may_give_the_day_when_only_the_month_is_known(self):
        self.listed("/guide", TAISHOSUJI, source="guide")
        event = next(event for event in self.calendar.events if event["id"] == TAISHOSUJI)
        event["occurrences"][0] |= {"start": None, "end": None, "state": "month_only"}
        event["basis"] = "last_known_date"
        self.calendar.save()
        self.site.pages["/guide"] = page(("大正筋縁日", "8月21日（土）"))
        self.assertEqual(self.held(), {TAISHOSUJI: "far_away"})
        self.site.pages["/guide"] = page(("大正筋縁日", "7月31日（土）"))
        self.assertEqual(self.kinds(self.run_update("2027-07-05")), {TAISHOSUJI: "listed"})
        edition = self.edition(TAISHOSUJI)
        self.assertEqual((edition["start"], edition["state"]), ("2027-07-31", "expected"))
        self.assertEqual(self.event(TAISHOSUJI)["basis"], "independent_list")
        self.site.pages["/guide"] = page(("大正筋縁日", "7月31日（土）中止または延期"))
        self.assertEqual(self.held("2027-07-19"), {TAISHOSUJI: "cancelled"})

    def test_what_an_unofficial_page_said_waits_while_it_cannot_be_read(self):
        event = next(event for event in self.calendar.events if event["id"] == TAISHOSUJI)
        event["occurrences"][0] |= {"start": None, "end": None, "state": "month_only"}
        self.listed("/guide", TAISHOSUJI, source="guide")
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = page(("駒林神社 夏祭り", "7月14日（水）"))
        given = page(("大正筋縁日", "7月31日（土）"))
        for day, answer, missed in (
            ("2027-07-05", given, []),
            ("2027-07-06", 503, [TAISHOSUJI]),
            ("2027-07-07", 503, [TAISHOSUJI]),
            ("2027-07-08", given, []),
            ("2027-07-09", 404, []),
        ):
            self.site.pages["/guide"] = answer
            looked = self.look(day)
            self.assertEqual(looked["missed"], missed, day)
            self.assertIn(TAISHOSUJI, {item["event"] for item in looked["observations"]}, day)
        self.assertNotIn(TAISHOSUJI, {item["event"] for item in self.look("2027-07-10")["observations"]})

    def dates(self, *lines: str, title: str = "大正筋縁日") -> dict[int, str]:
        self.site.pages["/summer"] = f"<title>{title}</title><h1>{title}</h1>" + "".join(
            f"<p>{line}</p>" for line in lines
        )
        report = self.run_update("2027-07-12")
        return self.kinds(report) | {item["event"]: item["reason"] for item in report["held"]}

    def test_only_a_page_with_our_date_and_no_other_confirms_it(self):
        self.listed("/summer", TAISHOSUJI)
        ours = "開催日：2027年7月24日（土）"
        for lines in (
            (ours,),
            (ours, "2027年7月24日（土）17時から"),
            (ours, "申込期間：2027年7月1日（木）～7月20日（火）"),
            (ours, "前回は2026年7月25日（土）に開催しました。"),
        ):
            self.assertEqual(self.dates(*lines), {TAISHOSUJI: "confirmed"}, lines)
            shutil.rmtree(self.data)
            shutil.copytree(self.saved, self.data)

    def test_our_date_among_others_waits_for_a_person(self):
        self.listed("/summer", TAISHOSUJI)
        for lines in (
            ("開催日：2027年7月24日（土）", "2027年7月31日（土） 花火を上げます"),
            ("開催日：2027年7月24日（土）", "雨の日は7月25日へ"),
            ("日時：2027年7月24日（土）", "日時：2027年7月31日（土）"),
        ):
            self.assertEqual(self.dates(*lines), {TAISHOSUJI: "among_others"}, lines)
            shutil.rmtree(self.data)
            shutil.copytree(self.saved, self.data)

    def test_a_name_that_is_only_alike_waits_for_a_person(self):
        self.listed("/summer", TAISHOSUJI)
        self.site.pages["/summer"] = "<h1>新大正筋縁日</h1><p>開催日：2027年7月24日（土）</p>"
        self.assertEqual(self.kinds(self.run_update("2027-07-12")), {TAISHOSUJI: "among_others"})

    def test_a_page_that_gives_another_day_never_confirms_ours(self):
        self.listed("/summer", TAISHOSUJI)
        for lines in (
            ("開催日：2027年7月31日（土）", "2027年7月24日（土） 前売券の発売を始めます"),
            ("2027年7月24日（土） 前売券の発売を始めます", "開催日：2027年7月31日（土）"),
        ):
            self.assertEqual(self.dates(*lines), {TAISHOSUJI: "another_date"}, lines)
            self.assertIn("2027-07-31", self.questions)
            self.assertEqual(self.edition(TAISHOSUJI)["state"], "expected")


if __name__ == "__main__":
    unittest.main()
