import sqlite3
import tempfile
import unittest
from email.message import Message
from io import BytesIO
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

import indexnow
from changed import changed_paths

SCHEMA = (indexnow.ROOT / "scripts/data/schema.sql").read_text(encoding="utf-8")
SITE = "https://yoibi.example"


def database(folder: Path, name: str, *changes: str) -> Path:
    path = folder / name
    connection = sqlite3.connect(path)
    connection.executescript(SCHEMA)
    connection.execute("PRAGMA foreign_keys = OFF")
    connection.execute(
        "INSERT INTO place (id, name_ja, kind, municipality_code, position_precision)"
        " VALUES (1, '海神社', 'shrine', '28108', 'unknown')"
    )
    for number, slug in ((1, "秋祭り-神戸市"), (2, "夏祭り-神戸市")):
        connection.execute(
            "INSERT INTO event (id, place_id, name_ja, type, has_fireworks, category, scale, motif,"
            " slug_ja, slug_en, festival_kind)"
            " VALUES (?, 1, ?, 'matsuri', 0, 'shrine', 'neighbourhood', 'general', ?, ?, 'general')",
            (number, slug, slug, f"{slug}-en"),
        )
        connection.execute(
            "INSERT INTO occurrence (event_id, year, month, state, checked_on)"
            " VALUES (?, 2027, 10, 'month_only', '2026-12-01')",
            (number,),
        )
    for change in changes:
        connection.execute(change)
    connection.commit()
    connection.close()
    return path


class ChangedTests(unittest.TestCase):
    def changed(self, *changes: str) -> list[str]:
        with tempfile.TemporaryDirectory() as name:
            folder = Path(name)
            return changed_paths(database(folder, "old"), database(folder, "new", *changes))

    def test_a_day_of_checking_is_no_change(self):
        self.assertEqual(self.changed("UPDATE occurrence SET checked_on = '2026-12-29'"), [])

    def test_a_new_date_gives_both_pages_of_that_festival_as_the_site_writes_them(self):
        self.assertEqual(
            self.changed("UPDATE occurrence SET month = 11 WHERE event_id = 1"),
            [
                "/en/events/%E7%A7%8B%E7%A5%AD%E3%82%8A-%E7%A5%9E%E6%88%B8%E5%B8%82-en",
                "/ja/events/%E7%A7%8B%E7%A5%AD%E3%82%8A-%E7%A5%9E%E6%88%B8%E5%B8%82",
            ],
        )

    def test_a_new_name_gives_the_old_address_too_and_a_place_all_its_festivals(self):
        self.assertEqual(len(self.changed("UPDATE event SET slug_ja = 'x' WHERE id = 1")), 3)
        self.assertEqual(len(self.changed("DELETE FROM event WHERE id = 2")), 2)
        self.assertEqual(len(self.changed("UPDATE place SET name_en = 'Umi Shrine'")), 4)


class SendingTests(unittest.TestCase):
    def closed(self, **answers: tuple[str, str]) -> str | None:
        with patch.object(indexnow, "get", side_effect=[answers["key"], answers["page"]]):
            return indexnow.why_closed(SITE, "abc")

    def test_nothing_goes_out_while_the_site_is_closed(self):
        self.assertIsNone(self.closed(key=("abc", ""), page=("", "")))
        self.assertIn("stay out", self.closed(key=("abc", ""), page=("", "noindex")))
        self.assertIn("key", self.closed(key=("404", ""), page=("", "")))
        with patch.object(indexnow, "get", side_effect=TimeoutError):
            self.assertIn("does not answer", indexnow.why_closed(SITE, "abc"))

    def test_addresses_go_in_parts_and_stop_at_a_refusal(self):
        many = [f"{SITE}/{number}" for number in range(indexnow.MOST + 1)]
        with patch.object(indexnow, "send", side_effect=[(200, ""), (202, "")]) as send, patch("builtins.print"):
            self.assertTrue(indexnow.deliver(SITE, "abc", many))
            self.assertEqual([len(call.args[2]) for call in send.call_args_list], [indexnow.MOST, 1])
        with patch.object(indexnow, "send", side_effect=[(403, "why")]), patch("builtins.print") as said:
            self.assertFalse(indexnow.deliver(SITE, "abc", many))
            self.assertIn("answer 403 why", said.call_args.args[0])

    def test_a_refusal_says_why(self):
        refused = HTTPError(indexnow.ENDPOINT, 403, "Forbidden", Message(), BytesIO(b"no key"))
        with patch.object(indexnow, "urlopen", side_effect=refused) as asked:
            self.assertEqual(indexnow.send(SITE, "abc", []), (403, "no key"))
        self.assertIn(f"{SITE}/abc.txt", asked.call_args.args[0].data.decode())

    def test_the_key_is_published_under_its_own_name(self):
        self.assertRegex(indexnow.key_of(), r"^[0-9a-f]{32}$")
