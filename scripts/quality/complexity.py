import subprocess
import sys

from settings import ROOT, load, tracked_files

SUFFIX = {"swift": ".swift", "python": ".py"}


def command(config: dict, language: str, folders: list[str]) -> list[str]:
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
        *folders,
    ]


def long_files(language: str, folders: list[str], limit: int) -> list[str]:
    prefixes = tuple(f"{folder}/" for folder in folders)
    names = [name for name in tracked_files() if name.startswith(prefixes) and name.endswith(SUFFIX[language])]
    sizes = {name: len((ROOT / name).read_text(encoding="utf-8").splitlines()) for name in names}
    return [f"{name}: {size} lines, the limit is {limit}" for name, size in sizes.items() if size > limit]


def main(argv: list[str]) -> int:
    language, *folders = argv
    gone = [folder for folder in folders if not (ROOT / folder).is_dir()]
    if gone or not folders:
        print(f"error: nothing to read in {gone}", file=sys.stderr)
        return 1
    config = load()
    errors = long_files(language, folders, config["complexity"]["maxFileLines"])
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    cmd = command(config, language, folders)
    print("$ " + " ".join(cmd), flush=True)
    code = subprocess.run(cmd, cwd=ROOT).returncode
    if code == 0 and not errors:
        print("complexity within limits")
    return 1 if errors else code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
