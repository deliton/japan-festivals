import tempfile
import unittest
from pathlib import Path

import unused_swift


class IndexTests(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.index = Path(folder.name)
        self.units = self.index / "v5" / "units"
        self.units.mkdir(parents=True)

    def test_an_empty_index_is_not_scanned(self) -> None:
        self.assertEqual(unused_swift.missing(self.index), ["YoibiApp", "EventDatabase"])

    def test_the_index_holds_app_and_core(self) -> None:
        (self.units / "YoibiApp.o-1A2B").touch()
        self.assertEqual(unused_swift.missing(self.index), ["EventDatabase"])
        (self.units / "EventDatabase.o-3C4D").touch()
        self.assertEqual(unused_swift.missing(self.index), [])


if __name__ == "__main__":
    unittest.main()
