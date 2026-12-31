import json
import os
import subprocess
import tempfile
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path

from editions import ROOT

GH = """#!/usr/bin/env bash
echo "$*" >> "$FOLDER/gh.log"
answer="$FOLDER/$1-$2-$4.json"
case "$1 $2" in
"run watch") [[ ! -e "$FOLDER/broken-$3" ]] ;;
"run list" | "pr list") jq -r "${@: -1}" "$answer" ;;
"pr view") echo "abc" ;;
"api --method") jq -r "${@: -1}" "$FOLDER/issues.json" ;;
"api repos/me/festivals/commits/abc/status") jq -r "${@: -1}" "$FOLDER/status.json" ;;
esac
"""
CONFIRMED, REVIEW = "feature/festival-dates-confirmed", "feature/festival-dates-review"
FOLLOWING = "feature/festival-dates-following"


class AfterProposingTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        (self.folder / "gh").write_text(GH)
        (self.folder / "gh").chmod(0o755)
        self.git("init", "-q", "-b", "main")
        self.git("init", "-q", "--bare", "remote.git")
        self.git("remote", "add", "origin", "remote.git")
        self.commit()
        self.git("push", "-q", "origin", "main")
        self.commit()

    def git(self, *words: str) -> str:
        return subprocess.run(["git", *words], cwd=self.folder, check=True, capture_output=True, text=True).stdout

    def commit(self) -> None:
        self.git("-c", "user.name=a", "-c", "user.email=a@example.com", "commit", "-q", "--allow-empty", "-m", "a")

    def answer(self, name: str, answer: list[dict] | dict) -> None:
        path = self.folder / f"{name}.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(answer))

    def run_script(self, name: str, **environment: str) -> int:
        (self.folder / "gh.log").write_text("")
        known = {"PATH": f"{self.folder}:{os.environ['PATH']}", "FOLDER": str(self.folder)}
        known |= {"GITHUB_STEP_SUMMARY": str(self.folder / "summary.md")}
        known |= {"GITHUB_REPOSITORY": "me/festivals", "PAUSE": "0"}
        script = ROOT / "scripts" / "data" / name
        done = subprocess.run(
            ["bash", str(script)], cwd=self.folder, env=os.environ | known | environment, capture_output=True, text=True
        )
        self.told = done.stdout + done.stderr
        self.calls = (self.folder / "gh.log").read_text().splitlines()
        return done.returncode

    def check(self, merge: str, published: str = "success") -> int:
        self.answer("status", {"statuses": [{"context": "Vercel", "state": published}]})
        self.answer("run-list-checks.yml", [{"databaseId": 1}])
        self.answer("run-list-ios-logic.yml", [{"databaseId": 2}])
        return self.run_script("check_and_merge.sh", BRANCH=CONFIRMED, NUMBER="7", MERGE=merge)

    def merges(self) -> list[str]:
        return [call for call in self.calls if call.startswith("pr merge")]

    def test_only_what_was_checked_is_merged(self):
        self.assertEqual(self.check("true"), 0)
        sha = self.git("rev-parse", "HEAD").strip()
        self.assertEqual(self.merges(), [f"pr merge 7 --squash --delete-branch --match-head-commit {sha}"])
        self.assertIn(
            f"workflow run checks.yml --ref {CONFIRMED} --field base={self.git('rev-parse', 'HEAD^').strip()}",
            self.calls,
        )
        self.assertIn("workflow run checks.yml --ref main", self.calls)
        self.assertIn("The website was published with it.", (self.folder / "summary.md").read_text())

    def test_a_merge_that_does_not_reach_the_website_is_a_failure(self):
        for state in ("failure", "pending"):
            self.assertEqual(self.check("true", state), 1)
            self.assertIn("was not published with it", self.told)

    def test_nothing_is_merged_while_the_switch_is_off(self):
        self.assertEqual(self.check("false"), 0)
        self.assertEqual(self.merges(), [])
        self.assertIn("waits for a person", (self.folder / "summary.md").read_text())

    def test_nothing_is_merged_on_another_main_than_the_one_checked(self):
        self.git("push", "-q", "origin", "HEAD:main")
        self.assertEqual(self.check("true"), 0)
        self.assertEqual(self.merges(), [])
        self.assertIn("main changed while the checks ran", self.told)

    def test_nothing_is_merged_when_a_check_fails(self):
        for number in ("1", "2"):
            broken = self.folder / f"broken-{number}"
            broken.touch()
            self.assertEqual(self.check("true"), 1)
            self.assertEqual(self.merges(), [])
            broken.unlink()

    def test_a_pull_request_that_waits_too_long_is_a_failure(self):
        def opened(days: int) -> list[dict]:
            return [{"number": 7, "createdAt": f"{datetime.now(UTC) - timedelta(days=days):%Y-%m-%dT%H:%M:%SZ}"}]

        for confirmed, review, status in ((2, 6, 0), (4, 0, 1), (0, 8, 1)):
            self.answer(f"pr-list-{CONFIRMED}", opened(confirmed))
            self.answer(f"pr-list-{REVIEW}", opened(review))
            self.answer(f"pr-list-{FOLLOWING}", [])
            self.assertEqual(self.run_script("waiting.sh"), status, self.told)
        self.assertIn("Pull request 7 has waited for more than 7 days", self.told)

    def test_a_daily_run_that_did_not_start_is_told(self):
        for days, status in ((1, 0), (3, 1)):
            self.answer("run-list-dates.yml", [{"createdAt": f"{datetime.now(UTC) - timedelta(days=days):%FT%TZ}"}])
            self.assertEqual(self.run_script("ran.sh"), status, self.told)
        self.answer("run-list-dates.yml", [])
        self.assertEqual(self.run_script("ran.sh"), 1)
        self.assertIn("last read on no day", self.told)

    def test_one_list_of_questions_is_opened_renewed_and_closed(self):
        title = "Festival dates: questions for a person"
        self.answer("issues", [{"number": 3, "title": "Something else"}])
        self.run_script("ask.sh", QUESTIONS="true", PARTIAL="false")
        self.assertIn("issue create", self.calls[-1])
        self.answer("issues", [{"number": 3, "title": "Something else"}, {"number": 4, "title": title}])
        for questions, partial, call in (
            ("true", "false", "issue edit 4"),
            ("false", "true", "repos/me/festivals/issues"),
            ("false", "false", "issue close 4"),
        ):
            self.assertEqual(self.run_script("ask.sh", QUESTIONS=questions, PARTIAL=partial), 0)
            self.assertIn(call, self.calls[-1])


if __name__ == "__main__":
    unittest.main()
