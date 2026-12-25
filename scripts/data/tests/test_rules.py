import unittest
from datetime import date

import rules


class RuleTests(unittest.TestCase):
    def check(self, code, year, first, last):
        self.assertEqual(rules.dates_of(rules.parse(code), year), (date.fromisoformat(first), date.fromisoformat(last)))

    def test_every_kind(self):
        self.check("F:10:10:3", 2027, "2027-10-10", "2027-10-12")
        self.check("S:7:3", 2027, "2027-07-18", "2027-07-18")
        self.check("S:9:-1", 2027, "2027-09-26", "2027-09-26")
        self.check("SAT:5:-1", 2027, "2027-05-29", "2027-05-29")
        self.check("MON:1:2", 2027, "2027-01-11", "2027-01-11")
        self.check("W:10:2", 2027, "2027-10-09", "2027-10-10")
        self.check("W:10:-1", 2027, "2027-10-30", "2027-10-31")
        self.check("SATSUN:8:4", 2027, "2027-08-28", "2027-08-29")
        self.check("WD:8:4:5:-1:0", 2027, "2027-08-27", "2027-08-28")
        self.check("WD:8:1:5:-1:0", 2026, "2026-07-31", "2026-08-01")
        self.check("WD:10:1:4:0:2", 2026, "2026-10-02", "2026-10-04")
        self.check("WD:7:3:0:-1:-1", 2027, "2027-07-18", "2027-07-18")
        self.check("NS:1:15", 2027, "2027-01-17", "2027-01-17")
        self.check("NEAR:8:20:5:0:0", 2027, "2027-08-21", "2027-08-21")
        self.check("NEAR:11:1:5:0:1", 2026, "2026-10-31", "2026-11-01")
        self.check("NEAR:8:20:5:-1:0", 2026, "2026-08-21", "2026-08-22")
        self.check("NEAR:2:29:6:0:0", 2027, "2027-02-28", "2027-02-28")
        self.check("NW:5:15", 2027, "2027-05-15", "2027-05-16")
        self.check("SD:-2:0", 2027, "2027-10-09", "2027-10-11")
        self.check("UMA:2", 2027, "2027-02-08", "2027-02-08")
        self.check("SETSU", 2027, "2027-02-03", "2027-02-03")

    def test_known_calendar_days(self):
        self.check("SETSU", 2025, "2025-02-02", "2025-02-02")
        self.check("UMA:2", 2026, "2026-02-01", "2026-02-01")
        self.check("UMA:2", 2025, "2025-02-06", "2025-02-06")
        self.check("SD:0:0", 2026, "2026-10-12", "2026-10-12")

    def test_no_guess_where_the_day_is_unknown(self):
        self.assertIsNone(rules.dates_of(rules.parse("M:10"), 2027))
        self.assertIsNone(rules.parse("M:").month)
        self.assertIsNone(rules.dates_of(rules.parse("SD:0:0"), 2021))
        self.assertIsNone(rules.nth_weekday(2027, 2, rules.MONDAY, 5))


if __name__ == "__main__":
    unittest.main()
