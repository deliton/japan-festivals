import tempfile
import unittest
from pathlib import Path

from ledger import Ledger, lasting_name


def at(name, place):
    return {"name_ja": name, "place": {"name_ja": place}}


class LedgerTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.path = Path(self.folder.name) / "ledger.json"

    def test_an_id_stays_after_saving_and_a_new_name_gets_the_next_one(self):
        first = Ledger(self.path)
        self.assertEqual(
            first.event_ids("27126", [at("夏祭り", "甲神社"), at("古代市", "乙公園")]), [271260001, 271260002]
        )
        first.save()
        again = Ledger(self.path)
        self.assertEqual(
            again.event_ids("27126", [at("古代市", "乙公園"), at("区民まつり", "丙公園")]), [271260002, 271260003]
        )

    def test_the_number_and_the_year_of_an_edition_do_not_make_another_festival(self):
        ledger = Ledger(self.path)
        ids = [ledger.event_ids("27126", [at(name, "広場")]) for name in ("第31回 納涼まつり", "第32回 納涼まつり2027")]
        self.assertEqual(ids[0], ids[1])
        self.assertEqual(lasting_name("第28回 ザ・まつり"), "ザ・まつり")

    def test_two_festivals_of_one_name_get_two_ids_whatever_their_order(self):
        ledger = Ledger(self.path)
        rows = [at("秋祭り", "甲神社"), at("秋祭り", "乙神社")]
        self.assertEqual(ledger.event_ids("27126", rows), [271260001, 271260002])
        self.assertEqual(ledger.event_ids("27126", rows[::-1]), [271260002, 271260001])

    def test_the_first_of_a_shared_name_keeps_the_id_given_before(self):
        ledger = Ledger(self.path)
        ledger.ids = {"event|27126|秋祭り": 271260007}
        self.assertEqual(
            ledger.event_ids("27126", [at("秋祭り", "甲神社"), at("秋祭り", "乙神社")]), [271260007, 271260008]
        )


if __name__ == "__main__":
    unittest.main()
