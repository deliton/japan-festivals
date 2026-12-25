#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
if ! python3 -c "import sys; sys.exit(sys.version_info < (3, 12))"; then
    echo "error: the checks need Python 3.12 or later, and python3 is $(python3 --version)" >&2
    exit 2
fi

exec python3 scripts/quality/run.py "$@"
