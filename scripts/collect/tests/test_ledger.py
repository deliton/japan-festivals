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

    def test_a_name_at_another_place_is_another_festival_whatever_was_known_before(self):
        ledger = Ledger(self.path)
        first, second = at("秋祭り", "甲神社"), at("秋祭り", "乙神社")
        self.assertEqual(ledger.event_ids("27126", [first]), [271260001])
        self.assertEqual(ledger.event_ids("27126", [second]), [271260002])
        self.assertEqual(ledger.event_ids("27126", [second, first]), [271260002, 271260001])

    def test_a_festival_that_carries_its_id_may_change_its_name(self):
        ledger = Ledger(self.path)
        ledger.event_ids("27126", [at("夏祭り", "甲神社")])
        renamed = at("天王祭", "甲神社") | {"id": 271260001}
        self.assertEqual(ledger.event_ids("27126", [at("秋祭り", "甲神社"), renamed]), [271260002, 271260001])

    def test_two_festivals_of_one_name_and_place_stop_the_compile(self):
        with self.assertRaisesRegex(ValueError, "different names"):
            Ledger(self.path).event_ids("27126", [at("第1回 例祭", "甲神社"), at("例祭", "甲神社")])

    def test_two_places_of_one_name_in_different_towns_are_two(self):
        ledger = Ledger(self.path)
        spots = [{"name_ja": "八幡神社", "town_ja": town} for town in ("天見", "小山田町")]
        self.assertEqual([ledger.place_id("27216", spot) for spot in spots], [272160001, 272160002])
        self.assertEqual(ledger.place_id("27216", spots[0] | {"qid": "Q9", "id": 272160001}), 272160001)


if __name__ == "__main__":
    unittest.main()
