import io
import re
import sys
import tokenize
from pathlib import Path

from settings import ROOT, tracked_files

HASH_LINE = re.compile(r"^\s*#(?!!)|\s#")
HEREDOC = re.compile(r"<<-?\s*(?P<quote>[\'\"]?)(?P<word>\w+)(?P=quote)")
TEXT_BLOCK = re.compile(r"^(?P<indent>\s*)(?:-\s+)?(?!run:)[\w-]+:\s*[|>][+-]?\s*$")
QUOTED = re.compile(r"'[^']*'|\"(?:\\.|[^\"\\])*\"")
SWITCH_OFF = re.compile(
    r"swiftlint:(?:disable|enable)|swift-format-ignore|(?:oxlint|eslint)-(?:disable|enable)"
    r"|prettier-ignore|jscpd:ignore|@ts-(?:ignore|nocheck|expect-error)|(?:v8|c8|istanbul) ignore"
)


def python_comments(text: str) -> list[int]:
    tokens = tokenize.generate_tokens(io.StringIO(text).readline)
    return [
        token.start[0]
        for token in tokens
        if token.type == tokenize.COMMENT and not (token.start == (1, 0) and token.string.startswith("#!"))
    ]


def without_heredocs(lines: list[str]) -> list[str]:
    kept, end = [], None
    for line in lines:
        found = None if end else HEREDOC.search(line)
        kept.append("" if end else line)
        if end and line.strip() == end:
            end = None
        elif found:
            end = found["word"]
    return kept


def without_text_blocks(lines: list[str]) -> list[str]:
    kept, indent = [], None
    for line in lines:
        if indent is not None and line.strip() and len(line) - len(line.lstrip()) <= indent:
            indent = None
        inside = indent is not None
        found = None if inside else TEXT_BLOCK.match(line)
        kept.append("" if inside else line)
        if found:
            indent = len(found["indent"])
    return kept


def hash_comments(text: str) -> list[int]:
    lines = without_heredocs(text.splitlines())
    return [number for number, line in enumerate(lines, start=1) if HASH_LINE.search(QUOTED.sub("''", line))]


def yaml_comments(text: str) -> list[int]:
    return hash_comments("\n".join(without_text_blocks(text.splitlines())))


def pattern_lines(pattern: str, text: str) -> list[int]:
    bare = QUOTED.sub(lambda found: "'" + "\n" * found.group().count("\n") + "'", text)
    return [bare.count("\n", 0, found.start()) + 1 for found in re.finditer(pattern, bare)]


def sql_comments(text: str) -> list[int]:
    return pattern_lines(r"--|/\*", text)


def css_comments(text: str) -> list[int]:
    return pattern_lines(r"/\*", text)


def switches(text: str) -> list[int]:
    return [text.count("\n", 0, found.start()) + 1 for found in SWITCH_OFF.finditer(text)]


READERS = {
    ".py": python_comments,
    ".sh": hash_comments,
    ".yml": yaml_comments,
    ".yaml": yaml_comments,
    ".toml": hash_comments,
    ".sql": sql_comments,
    ".css": css_comments,
    ".swift": switches,
    **dict.fromkeys((".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"), switches),
}


def comment_errors(files: list[str], root: Path = ROOT) -> list[str]:
    errors = []
    for name in files:
        reader = READERS.get(Path(name).suffix)
        if reader:
            lines = reader((root / name).read_text(encoding="utf-8"))
            errors += [f"{name}:{line}: code comment, or a mark that switches a check off" for line in lines]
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
