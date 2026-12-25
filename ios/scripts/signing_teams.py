#!/usr/bin/env python3
import re
import subprocess
import sys

CERTIFICATE = re.compile(r"-----BEGIN CERTIFICATE-----.+?-----END CERTIFICATE-----", re.DOTALL)
TEAM = re.compile(r"^\s*organizationalUnitName\s*=\s*([A-Z0-9]{10})\s*$", re.MULTILINE)
READ = ["openssl", "x509", "-noout", "-checkend", "0", "-subject", "-nameopt", "multiline"]


def teams(certificates: str) -> list[str]:
    found = []
    for certificate in CERTIFICATE.findall(certificates):
        answer = subprocess.run(READ, input=certificate, capture_output=True, text=True, check=False)
        if answer.returncode == 0:
            found += TEAM.findall(answer.stdout)
    return list(dict.fromkeys(found))


def main() -> int:
    found = teams(sys.stdin.read())
    if not found:
        print("error: no Apple Development certificate. Add one in Xcode:", file=sys.stderr)
        print("Settings, Accounts, Manage Certificates", file=sys.stderr)
        return 1
    print("\n".join(found))
    return 0


if __name__ == "__main__":
    sys.exit(main())
