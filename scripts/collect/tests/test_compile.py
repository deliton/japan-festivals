import unittest

from compile import with_newer


def edition(day, checked_on, state="expected"):
    return {"year": int(day[:4]), "start": day, "state": state, "checked_on": checked_on}


class CompileTests(unittest.TestCase):
    def test_an_edition_looked_at_later_by_the_update_stays(self):
        known = {"occurrences": [edition("2027-10-10", "2027-08-01", "confirmed")]}
        fresh = {"occurrences": [edition("2026-10-11", "2026-12-25"), edition("2027-10-09", "2026-12-25")]}
        rows = with_newer(known, fresh)["occurrences"]
        self.assertEqual(
            [(row["start"], row["state"]) for row in rows], [("2026-10-11", "expected"), ("2027-10-10", "confirmed")]
        )
        self.assertEqual(with_newer(None, fresh), fresh)


if __name__ == "__main__":
    unittest.main()
