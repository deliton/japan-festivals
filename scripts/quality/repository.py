import re
import sys
from fnmatch import fnmatchcase
from pathlib import Path

from settings import ROOT, git, load, tracked_files

PRIVATE_NAMES = re.compile(r"(^|/)(private|\.env(?!\.example$)[^/]*)(/|$)|\.(p12|p8|mobileprovision|pem|key)$")
LOCAL_PATHS = re.compile(
    r"(?:file://|(?<![\w.~/:@-]))/(?:(?:Users|home)/[A-Za-z0-9._-]+/|root/)|(?<![\w.~/:@-])/mnt/project-files"
)
CHECK_SETTINGS = (
    ".swiftlint.yml",
    ".swift-format",
    ".shellcheckrc",
    "ruff.toml",
    ".jscpd.json",
    ".periphery.yml",
    ".oxlintrc.json",
    ".prettierrc.json",
    ".prettierignore",
    "knip.json",
)
SWITCHES = (
    *CHECK_SETTINGS,
    ".ruff.toml",
    "pyproject.toml",
    ".gitleaks.toml",
    ".gitleaksignore",
    ".swift-format-ignore",
    ".ignore",
    ".eslintignore",
)
SWIFT_FOLDER = "ios/"


def private_errors(files: list[str]) -> list[str]:
    return [f"{name}: private file in the repository" for name in files if PRIVATE_NAMES.search(name)]


def image_errors(files: list[str], config: dict) -> list[str]:
    rules = config["images"]
    return [
        f"{name}: image or video file in the repository, keep a link with its licence instead"
        for name in files
        if Path(name).suffix.lower().lstrip(".") in rules["extensions"]
        and not any(fnmatchcase(name, pattern) for pattern in rules["ownArtwork"])
        and not name.startswith(rules["copies"]["folder"])
    ]


def switch_errors(files: list[str]) -> list[str]:
    return [
        f"{name}: this file can switch a check off, the settings live once, at the top of the repository"
        for name in files
        if Path(name).name in SWITCHES and name not in CHECK_SETTINGS
    ]


def ignored_errors(ignored: str) -> list[str]:
    names = [name for name in ignored.split("\0") if name]
    return [f"{name}: in the repository and in a .gitignore, so some checks would skip it" for name in names]


def swift_errors(files: list[str]) -> list[str]:
    return [
        f"{name}: Swift outside {SWIFT_FOLDER}, where the Swift checks look"
        for name in files
        if name.endswith(".swift") and not name.startswith(SWIFT_FOLDER)
    ]


def path_errors(files: list[str], root: Path = ROOT) -> list[str]:
    errors = []
    for name in files:
        content = (root / name).read_bytes()
        if b"\0" in content:
            continue
        for number, line in enumerate(content.decode("utf-8", errors="replace").splitlines(), start=1):
            if LOCAL_PATHS.search(line):
                errors.append(f"{name}:{number}: path of someone's own computer")
    return errors


def main() -> int:
    files = tracked_files()
    readable = [name for name in files if not name.startswith("scripts/quality/")]
    errors = private_errors(files) + image_errors(files, load()) + path_errors(readable)
    errors += switch_errors(files) + swift_errors(files)
    errors += ignored_errors(git("ls-files", "--cached", "--ignored", "--exclude-standard", "-z"))
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    if not errors:
        print(f"{len(files)} tracked files, nothing private, no photo files out of place, no local paths")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
