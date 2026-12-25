#!/usr/bin/env python3
import plistlib
import re
import subprocess
import sys
from pathlib import Path

CERTIFICATE = re.compile(r"-----BEGIN CERTIFICATE-----.+?-----END CERTIFICATE-----", re.DOTALL)
FIELD = re.compile(r"^\s*(commonName|organizationName|organizationalUnitName)\s*=\s*(.+?)\s*$", re.MULTILINE)
READ = ["openssl", "x509", "-noout", "-checkend", "0", "-subject", "-nameopt", "multiline,utf8,-esc_msb"]
ACCOUNTS = ("IDEProvisioningTeamByIdentifier", "IDEProvisioningTeams")
KINDS = ("individual", "free", "unknown", "company")

Team = tuple[str, str, str]


def kind_of(entry: dict) -> str:
    if str(entry.get("isFreeProvisioningTeam", "")).lower() in ("true", "1", "yes"):
        return "free"
    label = str(entry.get("teamType", "")).lower()
    if "individual" in label:
        return "individual"
    return "company" if "company" in label or "organization" in label or "enterprise" in label else "unknown"


def from_accounts(settings: dict) -> list[Team]:
    groups = [entries for key in ACCOUNTS for entries in (settings.get(key) or {}).values()]
    entries = [entry for group in groups for entry in group if entry.get("teamID")]
    return [(entry["teamID"], kind_of(entry), str(entry.get("teamName", ""))) for entry in entries]


def from_certificates(text: str) -> list[Team]:
    found = []
    for certificate in CERTIFICATE.findall(text):
        answer = subprocess.run(READ, input=certificate, capture_output=True, text=True, check=False)
        fields = dict(FIELD.findall(answer.stdout))
        if answer.returncode == 0 and "organizationalUnitName" in fields:
            name = fields.get("organizationName", "")
            kind = "individual" if name and f": {name} (" in fields.get("commonName", "") else "unknown"
            found.append((fields["organizationalUnitName"], kind, name))
    return found


def teams(settings: dict, certificates: str) -> list[Team]:
    found = from_accounts(settings) or from_certificates(certificates)
    known = {team[0]: team for team in reversed(found)}
    return sorted(known.values(), key=lambda team: KINDS.index(team[1]))


def main() -> int:
    try:
        settings = plistlib.loads(Path(sys.argv[1]).read_bytes())
    except (OSError, plistlib.InvalidFileException, ValueError):
        settings = {}
    found = teams(settings, sys.stdin.read())
    for team in found:
        print("\t".join(team))
    return 0 if found else 1


if __name__ == "__main__":
    sys.exit(main())
