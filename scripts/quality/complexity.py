import subprocess
import sys

from settings import ROOT, load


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


def main(argv: list[str]) -> int:
    language, *folders = argv
    cmd = command(load(), language, folders)
    print("$ " + " ".join(cmd), flush=True)
    code = subprocess.run(cmd, cwd=ROOT).returncode
    if code == 0:
        print("complexity within limits")
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
