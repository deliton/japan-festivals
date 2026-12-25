import unittest

from changes import areas_to_check, touched_areas
from settings import load

NOTHING = {"swift": False, "web": False, "data": False}
ALL = {"swift": True, "web": True, "data": True}


class ChangesTests(unittest.TestCase):
    def setUp(self):
        self.config = load()

    def test_each_area_wakes_only_its_own_checks(self):
        cases = {
            "ios/Yoibi/Map/MapView.swift": {"swift"},
            "src/app/globals.css": {"web"},
            "scripts/data/rules.py": {"data"},
            "data/catalog/27/27123.json": {"data"},
            "package.json": {"web", "data"},
        }
        for name, areas in cases.items():
            self.assertEqual(touched_areas([name], self.config), NOTHING | dict.fromkeys(areas, True), name)

    def test_documents_wake_nothing(self):
        self.assertEqual(touched_areas(["README.md", "docs/quality-pipeline.md", "LICENSE"], self.config), NOTHING)

    def test_a_change_to_the_checks_wakes_everything(self):
        for name in (".github/workflows/checks.yml", "quality/config.json", "scripts/quality/gate.py"):
            self.assertEqual(touched_areas([name], self.config), ALL, name)

    def test_an_unknown_file_wakes_everything(self):
        self.assertEqual(touched_areas(["README.md", "strange.bin"], self.config), ALL)

    def test_swift_checks_wait_for_the_first_swift_file(self):
        self.assertEqual(areas_to_check(None, ["src/a.ts"], self.config), ALL | {"swift": False})
        self.assertEqual(areas_to_check(None, ["ios/A.swift"], self.config), ALL)
        self.assertEqual(areas_to_check(["ios/A.swift"], ["ios/A.swift"], self.config), NOTHING | {"swift": True})


if __name__ == "__main__":
    unittest.main()
