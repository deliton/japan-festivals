import re
import unittest

from settings import ROOT

WEBSITE = ROOT / "src" / "components" / "legal" / "app-privacy-copy.ts"
APP = ROOT / "ios" / "Yoibi" / "Settings" / "PrivacyPage.swift"
SHORT = re.compile(r"short: \{.*?text: \[(.*?)\]", re.DOTALL)
LINE = re.compile(r'"([^"]+)"')
JOINED = re.compile(r'"\s*\+\s*"')


class AppPrivacyTests(unittest.TestCase):
    def test_the_app_says_what_the_page_says(self) -> None:
        parts = SHORT.findall(WEBSITE.read_text(encoding="utf-8"))
        self.assertEqual(len(parts), 2)
        shown = JOINED.sub("", APP.read_text(encoding="utf-8"))
        for part in parts:
            lines = LINE.findall(part)
            self.assertEqual(len(lines), 3)
            for line in lines:
                self.assertIn(f'"{line}"', shown)


if __name__ == "__main__":
    unittest.main()
