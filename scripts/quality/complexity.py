import subprocess
import sys

from settings import ROOT, load, tracked_files

SUFFIX = {"swift": ".swift", "python": ".py"}


def command(config: dict, language: str, files: list[str]) -> list[str]:
    limits = config["complexity"]
    return [
        "lizard",
        "--languages",
        language,
        "--CCN",
        str(limits["maxCyclomaticComplexity"]),
        "--length",
        str(limits["maxFunctionLines"]),
        "--arguments",
        str(limits["maxParameters"]),
        "--warnings_only",
        *files,
    ]


def long_files(files: list[str], limit: int) -> list[str]:
    sizes = {name: len((ROOT / name).read_text(encoding="utf-8").splitlines()) for name in files}
    return [f"{name}: {size} lines, the limit is {limit}" for name, size in sizes.items() if size > limit]


def main(argv: list[str]) -> int:
    language = argv[0]
    config = load()
    files = [name for name in tracked_files() if name.endswith(SUFFIX[language])]
    if not files:
        print(f"error: no {language} file to read", file=sys.stderr)
        return 1
    errors = long_files(files, config["complexity"]["maxFileLines"])
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    code = subprocess.run(command(config, language, files), cwd=ROOT).returncode
    if code == 0 and not errors:
        print(f"{len(files)} {language} files within the limits")
    return 1 if errors else code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
