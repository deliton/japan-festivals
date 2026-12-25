import json
import os
import plistlib
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from settings import ROOT

SCRIPTS = ("install_iphone.sh", "pick_iphone.py", "signing_teams.py")
STUBS = {
    "xcrun": """
        [ "$1" = devicectl ] && shift
        echo "$*" >>"$STAGE/calls"
        case "$*" in
        list*) cp "$STAGE/phones/$(next list phones)" "$4" ;;
        *install*) [ "$(next install)" -ge "${INSTALLS_AT:-1}" ] || { echo "${INSTALL_SAYS:-locked}"; exit 1; } ;;
        *launch*) [ "$(next launch)" -ge "${LAUNCHES_AT:-1}" ] ;;
        esac
    """,
    "defaults": """
        turn="$(next teams)"
        [ "$turn" -lt "${TEAMS_AT:-1}" ] || cat "$STAGE/xcode.plist"
    """,
    "xcodebuild": """
        echo "$*" >>"$STAGE/calls"
        [ -z "${BUILD_FAILS:-}" ] || { echo "a.swift:1:1: error: no"; exit 65; }
        [ "$(next build)" -ge "${BUILDS_AT:-1}" ] || { echo "error: $BUILD_SAYS"; exit 70; }
    """,
    "security": "exit 44",
    "open": 'echo "open $*" >>"$STAGE/calls"',
}
NEXT = """#!/usr/bin/env bash
next() {
    local turn=1
    [ ! -f "$STAGE/$1.turn" ] || turn=$(($(cat "$STAGE/$1.turn") + 1))
    echo "$turn" >"$STAGE/$1.turn"
    if [ -n "${2:-}" ]; then
        while [ ! -f "$STAGE/$2/$turn" ]; do turn=$((turn - 1)); done
    fi
    echo "$turn"
}
"""


def phone(pairing: str = "paired", mode: str = "enabled", kind: str = "iPhone", tunnel: str = "connected") -> dict:
    return {
        "identifier": "PAIR-ME",
        "hardwareProperties": {"deviceType": kind, "reality": "physical", "udid": f"UDID-{kind}"},
        "connectionProperties": {"pairingState": pairing, "tunnelState": tunnel, "transportType": "wired"},
        "deviceProperties": {"developerModeStatus": mode},
    }


def team(number: str, label: str, free: bool = False) -> dict:
    return {"teamID": number, "teamName": f"Name {number}", "teamType": label, "isFreeProvisioningTeam": free}


class IphoneTests(unittest.TestCase):
    def setUp(self):
        self.stage = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.stage)
        repository = self.stage / "repository"
        for folder in ("ios/scripts", "scripts/data"):
            (repository / folder).mkdir(parents=True)
        for name in SCRIPTS:
            shutil.copy(ROOT / "ios" / "scripts" / name, repository / "ios" / "scripts" / name)
        (repository / "ios/scripts/find_xcode.sh").write_text("#!/bin/sh\necho /X.app/Contents/Developer\n")
        (repository / "ios/scripts/find_xcode.sh").chmod(0o755)
        (repository / "scripts/data/build.py").write_text("print('built')\n")
        (self.stage / "bin").mkdir()
        (self.stage / "phones").mkdir()
        for name, body in STUBS.items():
            stub = self.stage / "bin" / name
            stub.write_text(NEXT + body)
            stub.chmod(0o755)
        self.script = repository / "ios/scripts/install_iphone.sh"

    def run_script(self, phones: list[list[dict]], teams: list[dict], **settings: str) -> tuple[int, str, str]:
        for turn, devices in enumerate(phones, 1):
            (self.stage / "phones" / str(turn)).write_text(json.dumps({"result": {"devices": devices}}))
        content = {"IDEProvisioningTeamByIdentifier": {"account": teams}}
        (self.stage / "xcode.plist").write_bytes(plistlib.dumps(content))
        path = f"{self.stage / 'bin'}:{os.environ['PATH']}"
        surroundings = os.environ | {"PATH": path, "STAGE": str(self.stage), "YOIBI_PAUSE": "0"} | settings
        answer = subprocess.run(
            [self.script], env=surroundings, capture_output=True, text=True, check=False, start_new_session=True
        )
        calls = (self.stage / "calls").read_text() if (self.stage / "calls").exists() else ""
        return answer.returncode, answer.stdout + answer.stderr, calls

    def test_builds_installs_and_opens(self):
        code, said, calls = self.run_script([[phone(kind="iPad"), phone()]], [team("MINE000001", "Individual")])
        self.assertEqual(code, 0, said)
        self.assertIn("Yoibi is open on the iPhone", said)
        self.assertIn("id=UDID-iPhone", calls)
        self.assertIn("DEVELOPMENT_TEAM=MINE000001", calls)
        self.assertIn("--device UDID-iPhone com.delitonjunior.Yoibi.dev", calls)

    def test_waits_for_the_cable_the_trust_and_developer_mode(self):
        turns = [[], [phone(pairing="unpaired")], [phone(mode="disabled")], [phone()]]
        code, said, calls = self.run_script(turns, [team("MINE000001", "Individual")])
        self.assertEqual(code, 0, said)
        for words in ("by cable", "tap Trust", "Developer Mode"):
            self.assertIn(words, said)
        self.assertIn("manage pair --device PAIR-ME", calls)

    def test_waits_for_an_account_in_xcode(self):
        code, said, calls = self.run_script([[phone()]], [team("FREE000001", "", free=True)], TEAMS_AT="3")
        self.assertEqual(code, 0, said)
        self.assertEqual(said.count("Sign in with your Apple account"), 1)
        self.assertEqual(calls.count("open -a /X.app"), 1)

    def test_never_picks_the_team_of_a_company_by_itself(self):
        company = team("WORK000001", "Company/Organization")
        code, said, calls = self.run_script([[phone()]], [company])
        self.assertEqual(code, 1, said)
        self.assertNotIn("xcodebuild", said)
        self.assertNotIn("DEVELOPMENT_TEAM", calls)
        code, said, calls = self.run_script([[phone()]], [company, team("MINE000001", "Individual")])
        self.assertEqual(code, 0, said)
        self.assertNotIn("WORK000001", calls)

    def test_tries_again_until_the_iphone_is_unlocked_and_trusts(self):
        mine = [team("MINE000001", "Individual")]
        code, said, _ = self.run_script([[phone()]], mine, INSTALLS_AT="3", LAUNCHES_AT="4")
        self.assertEqual(code, 0, said)
        self.assertIn("Unlock the iPhone and keep it unlocked", said)
        self.assertIn("VPN & Device Management", said)

    def test_a_build_that_waits_for_the_owner_starts_again(self):
        mine = [team("MINE000001", "Individual")]
        for words, asked in (
            ("No Accounts: Add a new account in Accounts settings.", "Sign in with your Apple account"),
            ("Yoibi iPhone is locked.", "The build starts again by itself"),
        ):
            (self.stage / "build.turn").unlink(missing_ok=True)
            code, said, _ = self.run_script([[phone()]], mine, BUILDS_AT="3", BUILD_SAYS=words)
            self.assertEqual(code, 0, said)
            self.assertEqual(said.count(asked), 1)

    def test_a_refused_app_stops_at_once(self):
        mine = [team("MINE000001", "Individual")]
        code, said, _ = self.run_script(
            [[phone()]], mine, INSTALLS_AT="9", INSTALL_SAYS="ApplicationVerificationFailed"
        )
        self.assertEqual(code, 1)
        self.assertIn("the iPhone refused the app", said)

    def test_a_failed_build_stops_with_the_reason(self):
        code, said, calls = self.run_script([[phone()]], [team("MINE000001", "Individual")], BUILD_FAILS="1")
        self.assertEqual(code, 1)
        self.assertIn("a.swift:1:1: error: no", said)
        self.assertNotIn("install app", calls)

    def test_a_missing_iphone_ends_with_an_error(self):
        away = phone(tunnel="unavailable")
        code, said, _ = self.run_script([[away]], [team("MINE000001", "Individual")])
        self.assertEqual(code, 1)
        self.assertIn("no iPhone was ready", said)


if __name__ == "__main__":
    unittest.main()
