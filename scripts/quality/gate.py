import json
import os
import sys

from run import CHECKS

EXTRA_JOBS = {"data-tests": ("data",), "website-tests": ("web", "data")}


def areas_of(job: str) -> tuple[str, ...]:
    if job in CHECKS:
        return CHECKS[job].areas
    return EXTRA_JOBS.get(job, ())


def skip_is_right(job: str, needs: dict) -> bool:
    outputs = needs.get("changes", {}).get("outputs", {})
    areas = areas_of(job)
    return bool(areas) and all(outputs.get(area) == "false" for area in areas)


def gate_errors(needs: dict) -> list[str]:
    errors = []
    for job, info in sorted(needs.items()):
        result = info.get("result")
        if result == "success" or (result == "skipped" and skip_is_right(job, needs)):
            continue
        errors.append(f"{job}: {result}")
    expected = {"changes", *CHECKS, *EXTRA_JOBS}
    return errors + [f"{job}: missing" for job in sorted(expected - needs.keys())]


def main() -> int:
    needs = json.loads(os.environ["NEEDS_JSON"])
    for job, info in sorted(needs.items()):
        print(f"{job}: {info.get('result')}")
    errors = gate_errors(needs)
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    print("quality gate failed" if errors else "quality gate passed")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
