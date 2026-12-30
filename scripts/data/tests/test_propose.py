import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from editions import ROOT

GH = """#!/usr/bin/env bash
echo "$*" >> "$GH_LOG"
if [[ "$1 $2" == "pr list" ]]; then
    jq -r "${@: -1}" "$GH_OPEN"
elif [[ "$1 $2" == "pr create" ]]; then
    echo "https://github.com/someone/something/pull/12"
fi
"""
OURS = '[{"number": 9, "isCrossRepository": true}, {"number": 7, "isCrossRepository": false}]'
BRANCH = "feature/festival-dates"


class ProposeTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.remote, self.work = self.folder / "remote.git", self.folder / "work"
        self.log, self.open = self.folder / "gh.log", self.folder / "open"
        self.open.write_text("[]")
        self.git(self.folder, "init", "-q", "--bare", "-b", "main", str(self.remote))
        self.git(self.folder, "clone", "-q", str(self.remote), str(self.work))
        (self.work / "data" / "catalog").mkdir(parents=True)
        (self.work / "build" / "refresh").mkdir(parents=True)
        (self.work / "build" / "refresh" / "pull-request.md").write_text("## Before\n")
        (self.work / ".gitignore").write_text("build/\n")
        shutil.copy(ROOT / "scripts" / "data" / "propose.sh", self.work)
        self.change("one")
        self.commit("person@example.com")
        self.git(self.work, "push", "-q", "origin", "HEAD:main")
        (self.folder / "gh").write_text(GH)
        (self.folder / "gh").chmod(0o755)

    def git(self, folder: Path, *words: str) -> str:
        return subprocess.run(["git", "-C", str(folder), *words], check=True, capture_output=True, text=True).stdout

    def change(self, text: str, path: str = "data/catalog/a.json") -> None:
        (self.work / path).write_text(text)

    def commit(self, email: str) -> None:
        self.git(self.work, "add", "-A")
        self.git(self.work, "-c", "user.name=a", "-c", f"user.email={email}", "commit", "-qm", "a")

    def propose(self, draft: str = "false", news: str = "true", partial: str = "false") -> subprocess.CompletedProcess:
        self.log.write_text("")
        environment = os.environ | {
            "PATH": f"{self.folder}:{os.environ['PATH']}",
            "GH_LOG": str(self.log),
            "GH_OPEN": str(self.open),
            "BRANCH": BRANCH,
            "HEADLINE": "Festival dates",
            "GITHUB_OUTPUT": str(self.folder / "output"),
            "DRAFT": draft,
            "NEWS": news,
            "PARTIAL": partial,
        }
        return subprocess.run(["bash", "propose.sh"], cwd=self.work, env=environment, capture_output=True, text=True)

    def calls(self) -> list[str]:
        return [" ".join(line.split()[:2]) for line in self.log.read_text().splitlines()]

    def test_opens_once_and_then_renews(self):
        self.change("two")
        self.assertEqual(self.propose().returncode, 0)
        self.assertEqual(self.calls(), ["auth setup-git", "pr list", "pr create"])
        self.assertNotIn("--draft", self.log.read_text())
        self.assertEqual((self.folder / "output").read_text(), "number=12\n")
        self.assertEqual(self.git(self.remote, "show", f"{BRANCH}:data/catalog/a.json"), "two")
        self.assertEqual(self.git(self.remote, "show", "main:data/catalog/a.json"), "one")

        self.git(self.work, "switch", "-q", "--detach", "origin/main")
        self.open.write_text(OURS)
        self.change("three")
        self.assertEqual(self.propose(draft="true").returncode, 0)
        self.assertEqual(self.calls(), ["auth setup-git", "pr list", "pr edit", "pr ready"])
        self.assertIn("pr ready 7 --undo", self.log.read_text())
        self.assertEqual(self.git(self.remote, "show", f"{BRANCH}:data/catalog/a.json"), "three")

    def test_a_pull_request_of_a_stranger_is_not_ours(self):
        self.open.write_text('[{"number": 9, "isCrossRepository": true}]')
        self.change("two")
        self.assertEqual(self.propose().returncode, 0)
        self.assertEqual(self.calls(), ["auth setup-git", "pr list", "pr create"])

    def test_a_change_that_looks_wrong_opens_a_draft(self):
        self.change("two")
        self.assertEqual(self.propose(draft="true").returncode, 0)
        self.assertIn("--draft", self.log.read_text())

    def test_never_writes_over_the_work_of_a_person(self):
        self.git(self.work, "switch", "-qc", BRANCH)
        self.change("by hand")
        self.commit("person@example.com")
        self.git(self.work, "push", "-q", "origin", BRANCH)
        self.git(self.work, "switch", "-q", "--detach", "origin/main")
        self.change("two")
        answer = self.propose()
        self.assertEqual(answer.returncode, 1)
        self.assertIn("Somebody added a commit", answer.stderr)
        self.assertEqual(self.git(self.remote, "show", f"{BRANCH}:data/catalog/a.json"), "by hand")

    def test_a_change_that_went_away_closes_the_pull_request(self):
        self.change("two")
        self.propose()
        self.git(self.work, "switch", "-q", "--detach", "origin/main")
        self.open.write_text(OURS)
        self.assertEqual(self.propose(news="false", partial="true").returncode, 0)
        self.assertNotIn("pr close", self.log.read_text())
        self.assertEqual(self.propose(news="false").returncode, 0)
        self.assertIn("pr close 7 --delete-branch", self.log.read_text())
        self.open.write_text("[]")
        self.change("looked at today")
        self.assertEqual(self.propose(news="false").returncode, 0)
        self.assertEqual(self.calls(), ["auth setup-git", "pr list"])

    def test_no_answer_from_the_server_is_not_an_empty_branch(self):
        self.change("two")
        self.git(self.work, "remote", "set-url", "origin", str(self.folder / "nowhere"))
        self.assertNotEqual(self.propose().returncode, 0)
        self.assertEqual(self.calls(), ["auth setup-git"])

    def test_other_files_and_an_empty_change_are_refused(self):
        answer = self.propose()
        self.assertEqual((answer.returncode, self.calls()), (1, ["auth setup-git", "pr list"]))
        self.assertEqual(self.propose(news="false").returncode, 0)
        self.change("x", "other.txt")
        answer = self.propose()
        self.assertEqual((answer.returncode, self.calls()), (1, []))
        self.assertIn("only change data/catalog", answer.stderr)


if __name__ == "__main__":
    unittest.main()
