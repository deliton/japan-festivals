import unittest

import projection
from evidence import announced_next, evidence_of

from tests.samples import ARTICLE, BLOG, CITY, HOSTS, festival, held


def next_year(**more):
    event = festival(**more)
    found = projection.forecast(event, evidence_of(event, HOSTS), announced_next(event, HOSTS, 2027))
    due = projection.due_year(event, evidence_of(event, HOSTS))
    return projection.next_occurrence(found, "2026-12-25", due), found


def reason(**more):
    event = festival(**more)
    evidence = evidence_of(event, HOSTS)
    return projection.reason_to_hold(event, evidence, projection.forecast(event, evidence, None), {"終わった祭り"})


class StateTests(unittest.TestCase):
    def test_only_an_official_page_confirms_a_date(self):
        for url, state in ((CITY, "confirmed"), (BLOG, "expected")):
            row, _ = next_year(date_2027={"start": "2027-01-09", "end": "2027-01-11", "url": url})
            self.assertEqual((row["start"], row["end"], row["state"]), ("2027-01-09", "2027-01-11", state))

    def test_two_years_that_agree_make_a_date_expected(self):
        row, found = next_year(rule="S:10:2", dates=[held("2025-10-12"), held("2026-10-11")])
        self.assertEqual((row["start"], row["state"], found.basis), ("2027-10-10", "expected", "past_dates"))

    def test_a_rule_known_from_an_article_alone_stays_uncertain(self):
        row, _ = next_year(rule="F:10:15:2", sources=[{"url": ARTICLE, "from": "encyclopedia", "gives": ["date"]}])
        self.assertEqual((row["start"], row["end"], row["state"]), ("2027-10-15", "2027-10-16", "uncertain"))

    def test_an_article_and_a_year_that_agree_are_two_sources(self):
        sources = [{"url": ARTICLE, "from": "encyclopedia", "gives": ["date"]}]
        row, found = next_year(rule="F:10:15:2", sources=sources, dates=[held("2026-10-15", "2026-10-16")])
        self.assertEqual((row["state"], found.basis), ("expected", "two_sources"))

    def test_one_article_with_the_rule_and_the_year_is_one_source(self):
        sources = [{"url": ARTICLE, "from": "encyclopedia", "gives": ["rule", "date"]}]
        row, _ = next_year(rule="F:10:15", sources=sources, dates=[held("2025-10-15", url=ARTICLE)])
        self.assertEqual(row["state"], "uncertain")

    def test_an_old_year_or_an_article_without_the_day_proves_nothing(self):
        sources = [{"url": ARTICLE, "from": "encyclopedia", "gives": ["date"]}]
        self.assertEqual(
            next_year(rule="F:10:15", sources=sources, dates=[held("2012-10-15")])[0]["state"], "uncertain"
        )
        named = [{"url": ARTICLE, "from": "encyclopedia", "gives": ["name"]}]
        self.assertEqual(next_year(rule="F:10:15", sources=named, dates=[held("2026-10-15")])[0]["state"], "uncertain")

    def test_a_festival_of_every_second_year_skips_the_next_one(self):
        row, _ = next_year(every_years=2, dates=[held("2026-11-07")])
        self.assertEqual((row["year"], row["month"], row["state"]), (2028, 11, "month_only"))
        row, _ = next_year(every_years=2, rule="SAT:11:1", dates=[held("2024-11-02"), held("2026-11-07")])
        self.assertEqual((row["start"], row["state"]), ("2028-11-04", "expected"))
        for dates in ([held("2025-11-08")], []):
            self.assertEqual(next_year(every_years=2, rule="SAT:11:2", dates=dates)[0]["year"], 2027)
        self.assertIsNone(reason(every_years=4, rule="SAT:11:1", dates=[held("2022-11-05")]))

    def test_two_rules_that_part_next_year_leave_the_date_uncertain(self):
        dates = [held("2025-08-22", "2025-08-23"), held("2026-08-28", "2026-08-29")]
        row, _ = next_year(rule="WD:8:4:4:0:1", dates=dates)
        self.assertEqual((row["start"], row["state"]), ("2027-08-27", "expected"))
        row, _ = next_year(rule="WD:10:-1:6:0:0", dates=[held("2025-10-26"), held("2026-10-25")])
        self.assertEqual((row["state"], row["alternative_start"]), ("uncertain", "2027-10-24"))
        row, _ = next_year(rule="NEAR:8:20:5:0:0", dates=[held("2024-08-17"), held("2026-08-22")])
        self.assertEqual((row["start"], row["state"]), ("2027-08-21", "expected"))
        row, _ = next_year(rule="NEAR:8:7:4:0:0", dates=[held("2025-08-08"), held("2026-08-07")])
        self.assertEqual(row["state"], "uncertain")

    def test_a_rule_around_the_leap_day_has_a_date_in_a_common_year(self):
        for rule in ("NEAR:2:29:6:0:0", "NS:2:29"):
            row, _ = next_year(rule=rule, dates=[held("2025-03-02"), held("2026-03-01")])
            self.assertEqual(row["start"], "2027-02-28")

    def test_a_rule_that_began_lately_is_not_held_against_older_years(self):
        dates = [held("2023-12-23"), held("2024-12-23"), held("2026-12-20")]
        row, _ = next_year(rule="S:12:3", rule_since=2026, rule_text="毎年", rule_url=dates[0]["url"], dates=dates)
        self.assertEqual((row["start"], row["state"]), ("2027-12-19", "expected"))
        row, _ = next_year(rule="S:12:3", rule_text="毎年", rule_url=dates[0]["url"], dates=dates)
        self.assertEqual(row["state"], "uncertain")

    def test_an_edition_called_off_is_not_confirmed(self):
        day = {"start": "2027-01-09", "end": "2027-01-11", "url": CITY, "state": "cancelled"}
        self.assertEqual(next_year(date_2027=day)[0]["state"], "cancelled")

    def test_a_blog_cannot_call_an_edition_off_and_the_city_can_anywhere(self):
        dates = [held("2025-10-12"), held("2026-10-11")]
        blog = {"start": "2027-10-10", "end": "2027-10-10", "url": BLOG, "state": "cancelled"}
        self.assertEqual(next_year(rule="S:10:2", dates=dates, date_2027=blog)[0]["state"], "expected")
        city = held("2027-10-10", state="cancelled")
        self.assertEqual(next_year(rule="S:10:2", dates=[*dates, city])[0]["state"], "cancelled")

    def test_a_festival_moved_to_another_day_shows_the_new_day(self):
        off, new = held("2027-10-10", state="cancelled"), held("2027-10-17", state="announced")
        for more in ({"dates": [off, new]}, {"dates": [off], "date_2027": new}):
            row, _ = next_year(rule="S:10:2", **more)
            self.assertEqual((row["start"], row["state"]), ("2027-10-17", "confirmed"))

    def test_another_address_of_one_article_is_not_another_article(self):
        mobile = ARTICLE.replace("https://ja.", "http://ja.m.")
        for url in (f"{ARTICLE}#祭事", f"{ARTICLE}?oldid=1", mobile):
            sources = [{"url": url, "from": "encyclopedia", "gives": ["date"]}]
            row, _ = next_year(rule="F:10:15", sources=sources, dates=[held("2026-10-15", url=ARTICLE)])
            self.assertEqual(row["state"], "uncertain", url)

    def test_the_organiser_stating_the_rule_is_enough(self):
        row, found = next_year(rule="F:5:18", rule_text="毎年5月18日", rule_url=CITY)
        self.assertEqual((row["state"], found.basis), ("expected", "ward_office"))

    def test_an_older_year_off_the_rule_makes_the_date_uncertain(self):
        dates = [held("2018-04-21"), held("2025-04-26"), held("2026-04-25")]
        self.assertEqual(next_year(rule="SAT:4:4", dates=dates)[0]["state"], "uncertain")

    def test_no_day_is_shown_when_the_newest_year_left_the_rule(self):
        dates = [held("2024-08-10"), held("2025-08-09"), held("2026-08-14")]
        row, _ = next_year(rule="SAT:8:2", dates=dates)
        self.assertEqual((row["start"], row["month"], row["state"]), (None, 8, "month_only"))

    def test_fourth_or_last_saturday_gives_both_days_and_no_certainty(self):
        row, _ = next_year(rule="SAT:7:4", dates=[held("2025-07-26"), held("2026-07-25")])
        self.assertEqual((row["start"], row["alternative_start"]), ("2027-07-24", "2027-07-31"))
        self.assertEqual(row["state"], "uncertain")

    def test_one_year_gives_a_month_and_near_its_edge_not_even_that(self):
        self.assertEqual(next_year(dates=[held("2026-08-15")])[0]["month"], 8)
        for day in ("2026-08-01", "2026-02-26", "2026-04-28"):
            self.assertIsNone(next_year(dates=[held(day)])[0]["month"], day)


class YearTests(unittest.TestCase):
    def test_an_announced_day_is_not_called_held(self):
        event = festival(dates=[held("2025-10-12"), held("2026-10-11", state="announced")])
        evidence = evidence_of(event, HOSTS)
        self.assertEqual(projection.past(evidence), [{"year": 2025, "day": "2025-10-12", "state": "held"}])
        self.assertEqual([row["state"] for row in projection.this_year(evidence, "2026-12-25")], ["confirmed"])

    def test_a_cancelled_year_stays_with_its_day(self):
        event = festival(dates=[held("2026-10-11", state="announced"), held("2026-10-11", state="cancelled")])
        rows = projection.this_year(evidence_of(event, HOSTS), "2026-12-25")
        self.assertEqual([(row["start"], row["state"]) for row in rows], [("2026-10-11", "cancelled")])

    def test_a_longer_announcement_does_not_undo_a_cancellation(self):
        event = festival(
            dates=[held("2026-10-10", state="cancelled"), held("2026-10-10", "2026-10-11", state="announced")]
        )
        rows = projection.this_year(evidence_of(event, HOSTS), "2026-12-25")
        self.assertEqual([row["state"] for row in rows], ["cancelled"])
        event = festival(dates=[held("2026-10-10", state="announced"), held("2026-10-10", state="not_held")])
        rows = projection.this_year(evidence_of(event, HOSTS), "2026-12-25")
        self.assertEqual([row["state"] for row in rows], ["cancelled"])


class HoldTests(unittest.TestCase):
    def test_what_stays_private(self):
        dates = [held("2026-10-11")]
        self.assertIsNone(reason(dates=dates))
        self.assertEqual(reason(dates=dates, visit="doubtful"), "doubtful")
        self.assertEqual(reason(dates=dates, once=True), "it happened once")
        self.assertEqual(reason(dates=dates, place={"name_ja": "会場不明"}), "its place is not known")
        self.assertEqual(reason(dates=dates, name_ja="終わった祭り"), "ended")
        self.assertEqual(reason(dates=[held("2014-08-02")]), "last seen before 2024")
        self.assertEqual(reason(), "no date, rule or month")

    def test_a_listing_gives_no_page_and_no_date(self):
        listing = "https://listing.example/1"
        event = festival(dates=[held("2026-10-11", url=listing)], sources=[{"url": listing}])
        self.assertEqual(evidence_of(event, HOSTS).dated, [])
        self.assertEqual(reason(**event), "no page that may be used")


if __name__ == "__main__":
    unittest.main()
