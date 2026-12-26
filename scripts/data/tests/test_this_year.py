import unittest
from datetime import date

import build_db
import rules


def reading_day(event: dict) -> date:
    return date.fromisoformat(min(item["checked_on"] for item in event["occurrences"]))


def lacks_this_year(event: dict) -> bool:
    rule = rules.parse(event["rule"] or "")
    read_on = reading_day(event)
    days = rules.dates_of(rule, read_on.year) if rule and event["every_years"] == 1 else None
    return bool(days) and days[1] > read_on and all(item["year"] != read_on.year for item in event["occurrences"])


def yearly(rule: str | None, *years: int, every: int = 1) -> dict:
    shown = [{"year": year, "checked_on": "2026-12-25"} for year in years]
    return {"rule": rule, "every_years": every, "occurrences": shown}


class CatalogueTests(unittest.TestCase):
    def test_a_yearly_festival_still_to_come_this_year_shows_this_year(self):
        events = build_db.load("open")[0]["events"]
        self.assertEqual([(event["id"], event["name_ja"]) for event in events if lacks_this_year(event)], [])


class ThisYearTests(unittest.TestCase):
    def test_a_day_ahead_that_only_shows_next_year_is_found(self):
        self.assertTrue(lacks_this_year(yearly("F:12:31", 2027)))
        self.assertTrue(lacks_this_year(yearly("F:12:18:33", 2027)))

    def test_a_festival_that_shows_this_year_is_fine(self):
        self.assertFalse(lacks_this_year(yearly("F:12:31", 2026, 2027)))

    def test_what_is_over_has_no_day_or_skips_years_is_not_asked(self):
        for event in (
            yearly("F:12:25", 2027),
            yearly("M:12", 2027),
            yearly(None, 2027),
            yearly("F:12:31", 2027, every=2),
        ):
            self.assertFalse(lacks_this_year(event))
