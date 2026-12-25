import argparse
import os
import subprocess
import sys
import tempfile
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

import tools
from changes import areas_to_check, changed_files
from settings import ROOT, git, load, tracked_files

Commands = list[list[str]]
GITLEAKS_FLAGS = ("--redact", "--verbose", "--ignore-gitleaks-allow")
SWIFT_FORMAT = ("swift", "format", "lint", "--strict", "--recursive", "--parallel", "--configuration", ".swift-format")


@dataclass(frozen=True)
class Check:
    name: str
    commands: Callable[[str], Commands]
    areas: tuple[str, ...] = ()
    needs: tuple[str, ...] = ()


def quality(script: str, *args: str) -> list[str]:
    return [sys.executable, f"scripts/quality/{script}", *args]


def script_commands(_base: str) -> Commands:
    files = tracked_files()
    shell = [name for name in files if name.endswith(".sh")]
    python = [name for name in files if name.endswith(".py")]
    return [
        ["ruff", "check", "--no-cache", "--config", "ruff.toml", *python],
        ["ruff", "format", "--no-cache", "--config", "ruff.toml", "--check", *python],
        quality("complexity.py", "python"),
        [sys.executable, "-m", "unittest", "discover", "-s", "scripts/quality/tests", "-t", "scripts/quality"],
        ["shellcheck", *shell],
        ["actionlint"],
    ]


def repository_commands(_base: str) -> Commands:
    scripts = ("repository.py", "comments.py", "licences.py", "photos.py", "languages.py")
    return [quality(script) for script in scripts]


def secret_commands(base: str) -> Commands:
    history = ["gitleaks", "git", *GITLEAKS_FLAGS]
    return [
        [*history, f"--log-opts={base}..HEAD", "."] if base else [*history, "."],
        quality("tree.py", "gitleaks", "dir", *GITLEAKS_FLAGS),
    ]


def duplication_commands(_base: str) -> Commands:
    return [["npx", "--yes", "jscpd@5.4.4", "--config", ".jscpd.json"]]


def website_commands(_base: str) -> Commands:
    reporter = ["--format", "github"] if os.environ.get("GITHUB_ACTIONS") else []
    return [
        ["next", "typegen"],
        ["tsc", "--noEmit"],
        ["npm", "run", "--silent", "lint", "--", *reporter],
        ["npm", "run", "--silent", "format:check"],
        ["knip"],
    ]


def swift_format_commands(_base: str) -> Commands:
    return [tools.swift_command(tools.SWIFT_IMAGE, [*SWIFT_FORMAT, "ios"])]


def swift_lint_commands(_base: str) -> Commands:
    reporter = ["--reporter", "github-actions-logging"] if os.environ.get("GITHUB_ACTIONS") else []
    command = ["swiftlint", "lint", "--strict", "--config", ".swiftlint.yml", *reporter]
    return [tools.swift_command(tools.SWIFTLINT_IMAGE, command)]


def swift_complexity_commands(_base: str) -> Commands:
    return [quality("complexity.py", "swift")]


CHECKS = {
    "scripts": Check("Scripts and workflows", script_commands, needs=("python",)),
    "repository": Check("Repository rules", repository_commands),
    "secrets": Check("Secrets", secret_commands, needs=("gitleaks",)),
    "duplication": Check("Duplication", duplication_commands),
    "website": Check("Website lint", website_commands, areas=("web",), needs=("node",)),
    "swift-format": Check("Swift format", swift_format_commands, areas=("swift",)),
    "swift-lint": Check("SwiftLint", swift_lint_commands, areas=("swift",), needs=("swiftlint",)),
    "swift-complexity": Check("Swift complexity", swift_complexity_commands, areas=("swift",), needs=("python",)),
}
SWIFT_TOOLS = ("swift-format", "swift-lint")
NOT_RUN = "NOT RUN, needs a Mac or Docker"


def execute(check: Check, base: str, output: int | None = None) -> bool:
    passed = True
    for command in check.commands(base):
        done = subprocess.run(command, cwd=ROOT, env=tools.environment(), stdout=output, stderr=output)
        passed = passed and done.returncode == 0
    return passed


def run_one(name: str, base: str) -> int:
    install([name])
    return 0 if execute(CHECKS[name], base) else 1


def recorded(name: str, base: str) -> tuple[str, float, str]:
    started = time.monotonic()
    with tempfile.TemporaryFile() as log:
        passed = execute(CHECKS[name], base, log.fileno())
        log.seek(0)
        text = log.read().decode("utf-8", errors="replace")
    return "pass" if passed else "FAIL", time.monotonic() - started, text


def selected(base: str) -> dict[str, str]:
    areas = areas_to_check(changed_files(base), tracked_files(), load())
    answer = {}
    for name, check in CHECKS.items():
        wanted = not check.areas or any(areas[area] for area in check.areas)
        answer[name] = "run" if wanted else "not touched"
    if any(answer[name] == "run" for name in SWIFT_TOOLS) and not tools.swift_tools_answer():
        answer |= dict.fromkeys(SWIFT_TOOLS, NOT_RUN)
    return answer


def install(names: list[str]) -> None:
    for tool in sorted({tool for name in names for tool in CHECKS[name].needs}):
        tools.INSTALLERS[tool]()


def report(plan: dict[str, str], results: dict[str, tuple[str, float, str]]) -> None:
    for name, (state, _, text) in results.items():
        if state == "FAIL":
            print(f"\n==> {CHECKS[name].name}\n{text}")
    print("\nChecks:")
    for name, state in plan.items():
        line = f"{results[name][0]} ({results[name][1]:.1f} s)" if name in results else state
        print(f"  {CHECKS[name].name}: {line}")


def run_all(base: str) -> int:
    plan = selected(base)
    names = [name for name, state in plan.items() if state == "run"]
    install(names)
    with ThreadPoolExecutor() as pool:
        results = dict(zip(names, pool.map(lambda name: recorded(name, base), names), strict=True))
    report(plan, results)
    passed = all(state == "pass" for state, _, _ in results.values())
    return 0 if passed and NOT_RUN not in plan.values() else 1


def base_commit() -> str:
    git("fetch", "--quiet", "origin", "main")
    return git("merge-base", "origin/main", "HEAD").strip()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("check", nargs="?", choices=[*CHECKS, "all"], default="all")
    args = parser.parse_args(argv)
    if args.check != "all":
        return run_one(args.check, os.environ.get("BASE_SHA", ""))
    if git("status", "--porcelain"):
        print("error: commit or stash your changes first, the checks read committed code", file=sys.stderr)
        return 2
    return run_all(base_commit())


if __name__ == "__main__":
    sys.exit(main())
