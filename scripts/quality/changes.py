import argparse
import sys
from fnmatch import fnmatchcase
from pathlib import Path

from settings import git, load, tracked_files

CODE_AREAS = ("swift", "web", "data")


def matches(name: str, patterns: list[str]) -> bool:
    return any(fnmatchcase(name, pattern) for pattern in patterns)


def touched_areas(files: list[str], config: dict) -> dict[str, bool]:
    touched = dict.fromkeys(CODE_AREAS, False)
    for name in files:
        areas = [area for area, patterns in config["areas"].items() if matches(name, patterns)]
        if matches(name, config["everything"]) or not areas:
            return dict.fromkeys(CODE_AREAS, True)
        touched.update({area: True for area in areas if area in touched})
    return touched


def areas_to_check(files: list[str] | None, tracked: list[str], config: dict) -> dict[str, bool]:
    touched = dict.fromkeys(CODE_AREAS, True) if files is None else touched_areas(files, config)
    has_swift = any(name.endswith(".swift") for name in tracked)
    return touched | {"swift": touched["swift"] and has_swift}


def changed_files(base: str) -> list[str]:
    return [name for name in git("diff", "--name-only", "--no-renames", "-z", f"{base}...HEAD").split("\0") if name]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="")
    parser.add_argument("--github-output", default="")
    args = parser.parse_args(argv)
    files = changed_files(args.base) if args.base else None
    areas = areas_to_check(files, tracked_files(), load())
    lines = "".join(f"{area}={str(needed).lower()}\n" for area, needed in areas.items())
    print(lines, end="")
    if args.github_output:
        with Path(args.github_output).open("a", encoding="utf-8") as output:
            output.write(lines)
    return 0


if __name__ == "__main__":
    sys.exit(main())
