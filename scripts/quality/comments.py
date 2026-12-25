import io
import re
import sys
import tokenize
from pathlib import Path

from settings import ROOT, tracked_files

HASH_LINE = re.compile(r"^\s*#(?!!)|\s#\s")
QUOTED = re.compile(r"'[^']*'|\"(?:\\.|[^\"\\])*\"")
SWIFT_SWITCH_OFF = re.compile(r"swiftlint:(?:disable|enable)|swift-format-ignore|periphery:ignore")


def python_comments(text: str) -> list[int]:
    tokens = tokenize.generate_tokens(io.StringIO(text).readline)
    return [
        token.start[0]
        for token in tokens
        if token.type == tokenize.COMMENT and not (token.start == (1, 0) and token.string.startswith("#!"))
    ]


def hash_comments(text: str) -> list[int]:
    lines = enumerate(text.splitlines(), start=1)
    return [number for number, line in lines if HASH_LINE.search(QUOTED.sub("''", line))]


def pattern_lines(pattern: str, text: str) -> list[int]:
    bare = QUOTED.sub(lambda found: "'" + "\n" * found.group().count("\n") + "'", text)
    return [bare.count("\n", 0, found.start()) + 1 for found in re.finditer(pattern, bare)]


def sql_comments(text: str) -> list[int]:
    return pattern_lines(r"--|/\*", text)


def css_comments(text: str) -> list[int]:
    return pattern_lines(r"/\*", text)


def swift_switches(text: str) -> list[int]:
    return [text.count("\n", 0, found.start()) + 1 for found in SWIFT_SWITCH_OFF.finditer(text)]


READERS = {
    ".py": python_comments,
    ".sh": hash_comments,
    ".yml": hash_comments,
    ".yaml": hash_comments,
    ".toml": hash_comments,
    ".sql": sql_comments,
    ".css": css_comments,
    ".swift": swift_switches,
}


def comment_errors(files: list[str], root: Path = ROOT) -> list[str]:
    errors = []
    for name in files:
        reader = READERS.get(Path(name).suffix)
        if reader:
            lines = reader((root / name).read_text(encoding="utf-8"))
            errors += [f"{name}:{line}: code comment" for line in lines]
    return errors


def main() -> int:
    errors = comment_errors(tracked_files())
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    if not errors:
        print("no code comments")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
