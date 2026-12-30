import argparse
import contextlib
import io
import shutil
import tempfile
import unittest
from pathlib import Path

import refresh
import tree
from editions import SAMPLE
from update.calendar import Calendar
from update.pages import Pages

from tests.festival_site import Site

SOURCES = {
    "city": {
        "name_ja": "市",
        "name_en": "City",
        "terms": "CC-BY-4.0",
        "use": "open",
        "attribution": None,
        "official": True,
    },
    "guide": {"name_ja": "案内", "name_en": "Guide", "terms": "CC-BY-4.0", "use": "open", "attribution": None},
    "shrine": {
        "name_ja": "神社",
        "name_en": "Shrine",
        "terms": "unstated",
        "use": "facts_only",
        "attribution": None,
        "official": True,
    },
    "closed": {
        "name_ja": "雑誌",
        "name_en": "Magazine",
        "terms": "reserved",
        "use": "not_allowed",
        "attribution": None,
        "official": True,
    },
}
KOMAGABAYASHI, TAISHOSUJI, NAGATA, SHINYO, MURO, MANO = 1158, 1174, 1177, 1189, 1192, 1193
MINATO = 1423
HOSHI, IKEDA, MYOSENJI, CHORAKU = 1204, 1207, 1213, 1214


def page(*rows: tuple[str, str], year: int = 2027) -> str:
    cells = "".join(f"<tr><td>{name}</td><td>{when}</td></tr>" for name, when in rows)
    return f"<h1>夏祭り</h1><p>{year}年7月1日更新</p><table>{cells}</table>"


class RefreshCase(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.data = self.root / "data"
        shutil.copytree(SAMPLE / "data", self.data)
        self.site = self.enterContext(Site())
        self.site.pages["/robots.txt"] = "User-agent: *\nDisallow: /private/"
        self.calendar = Calendar(self.data)
        for event in self.calendar.events:
            event["sources"] = []
        self.calendar.save()

    def event(self, number: int) -> dict:
        return next(event for event in Calendar(self.data).events if event["id"] == number)

    def edition(self, number: int) -> dict:
        return self.event(number)["occurrences"][-1]

    def listed(self, path: str, *numbers: int, source: str = "city") -> None:
        for event in self.calendar.events:
            if event["id"] in numbers:
                event["sources"].append({"source": source, "url": self.site.url(path), "checked_on": "2026-12-25"})
        self.calendar.save()

    def look(self, today: str, everything: bool = False) -> dict:
        options = argparse.Namespace(
            today=today,
            within=1000 if everything else refresh.NONE_MORE,
            edition="open",
            part=None,
            cache=self.root / "cache",
            observations=self.root / "observations.json",
            report=self.root / "report",
        )
        pages = Pages(options.cache, schemes=("http",), pause=0)
        with contextlib.redirect_stdout(io.StringIO()):
            refresh.look_command(options, Calendar(self.data), SOURCES, pages)
        self.options = options
        return tree.read_json(options.observations)

    def run_update(self, today: str, everything: bool = False) -> dict:
        self.look(today, everything)
        with contextlib.redirect_stdout(io.StringIO()):
            refresh.apply_command(self.options, Calendar(self.data), SOURCES)
        self.pull_request = (self.root / "report" / "pull-request.md").read_text("utf-8")
        self.questions = (self.root / "report" / "questions.md").read_text("utf-8")
        return tree.read_json(self.root / "report" / "report.json")

    def kinds(self, report: dict) -> dict[int, str]:
        return {change["event"]: change["kind"] for change in report["changes"] if change["kind"] != "next_year"}

    def held(self, today: str = "2027-07-05") -> dict[int, str]:
        report = self.run_update(today)
        self.assertEqual(self.kinds(report), {})
        return {item["event"]: item["reason"] for item in report["held"]}
