import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SCRIPT = "scripts/data/site_unchanged.sh"
LIST = "scripts/data/unused_by_site.txt"
UNUSED = (ROOT / LIST).read_text().splitlines()
TRACE = """
import os, runpy, sys
seen = set()
def hook(event, given):
    if event in ("open", "os.listdir", "os.scandir") and given and isinstance(given[0], (str, os.PathLike)):
        seen.add(os.path.realpath(given[0]))
sys.addaudithook(hook)
script, listing, *rest = sys.argv[1:]
sys.argv = [script, *rest]
sys.path.insert(0, os.path.dirname(script))
runpy.run_path(script, run_name="__main__")
seen |= {os.path.realpath(module.__file__) for module in sys.modules.values() if getattr(module, "__file__", None)}
open(listing, "w").write("\\n".join(seen))
"""


def is_unused(path: str) -> bool:
    return any(
        path.startswith(name.removesuffix("**"))
        if name.endswith("/**")
        else path == name or (name == "*.md" and "/" not in path and path.endswith(".md"))
        for name in UNUSED
    )


class Repository:
    def __init__(self, folder: str):
        self.folder = Path(folder)
        self.git("init", "-q")
        for name in (SCRIPT, LIST):
            (self.folder / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(ROOT / name, self.folder / name)
        self.commit("src/app/page.tsx")

    def git(self, *words: str) -> str:
        who = ("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false")
        return subprocess.run(
            ("git", *who, *words), cwd=self.folder, check=True, capture_output=True, text=True
        ).stdout.strip()

    def commit(self, *paths: str) -> str:
        for path in paths:
            file = self.folder / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(f"{file.read_text() if file.exists() else ''}more\n")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "Change")
        return self.git("rev-parse", "HEAD")

    def code(self, before: str | None, script: Path | None = None) -> int:
        variables = {name: value for name, value in os.environ.items() if name != "VERCEL_GIT_PREVIOUS_SHA"}
        if before is not None:
            variables["VERCEL_GIT_PREVIOUS_SHA"] = before
        return subprocess.run([script or self.folder / SCRIPT], env=variables, capture_output=True).returncode


class SiteUnchanged(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.repository = Repository(folder.name)
        self.first = self.repository.git("rev-parse", "HEAD")

    def test_skips_what_the_site_never_reads(self):
        self.repository.commit("docs/search.md", "README.md", "ios/App.swift", "tests/list.test.ts")
        self.repository.commit(".github/workflows/checks.yml", "scripts/data/refresh.py", "data/links/27/27100.json")
        self.assertEqual(self.repository.code(self.first), 0)

    def test_builds_for_each_part_of_the_site(self):
        for path in (
            "src/app/layout.tsx",
            "public/photos/1.webp",
            "data/catalog/27/27100.json",
            "data/media/images/27.json",
            "scripts/data/rules.py",
            "package-lock.json",
            "vercel.json",
            "next.config.ts",
            "something-new/file.txt",
            LIST,
        ):
            with self.subTest(path):
                before = self.repository.git("rev-parse", "HEAD")
                self.repository.commit(path)
                self.assertEqual(self.repository.code(before), 1)

    def test_builds_when_an_earlier_commit_of_the_push_changed_the_site(self):
        self.repository.commit("src/app/page.tsx")
        self.repository.commit("docs/search.md")
        self.assertEqual(self.repository.code(self.first), 1)

    def test_builds_when_a_file_of_the_site_goes_away(self):
        self.repository.git("rm", "-q", "src/app/page.tsx")
        self.repository.git("commit", "-q", "-m", "Remove")
        self.assertEqual(self.repository.code(self.first), 1)

    def test_builds_when_it_cannot_compare(self):
        head = self.repository.commit("docs/search.md")
        for before in (None, "", "0" * 40, "nonsense", head):
            with self.subTest(before):
                self.assertEqual(self.repository.code(before), 1)

    def test_builds_when_a_shallow_copy_does_not_reach_the_last_deployment(self):
        for _ in range(3):
            self.repository.commit("docs/search.md")
        with tempfile.TemporaryDirectory() as folder:
            self.repository.git("clone", "-q", "--depth", "2", f"file://{self.repository.folder}", f"{folder}/copy")
            script = Path(folder, "copy", SCRIPT)
            self.assertEqual(self.repository.code(self.first, script), 1)
            self.assertEqual(self.repository.code(self.repository.git("rev-parse", "HEAD^"), script), 0)


class ReadByTheBuild(unittest.TestCase):
    def test_reads_nothing_that_the_list_calls_unused(self):
        with tempfile.TemporaryDirectory() as folder:
            sample, listing = Path(folder).resolve() / "sample", Path(folder, "seen.txt")
            shutil.copytree(ROOT / "tests/sample/data", sample / "data")
            script = ROOT / "scripts/data/build.py"
            command = [sys.executable, "-c", TRACE, str(script), str(listing), "--root", str(sample)]
            subprocess.run(command, check=True, capture_output=True, cwd=ROOT)
            seen = [Path(line) for line in listing.read_text().splitlines()]
        read = [
            path.relative_to(base).as_posix() for base in (sample, ROOT) for path in seen if path.is_relative_to(base)
        ]
        self.assertIn("scripts/data/rules.py", read)
        self.assertTrue(any(path.startswith("data/catalog/") for path in read))
        self.assertEqual([path for path in read if is_unused(path)], [])
