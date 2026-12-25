#!/usr/bin/env bash
set -euo pipefail

usage="usage: landing_screens.sh <folder> [names]"
scripts="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "${1:?$usage}" "$scripts/../build"
out="$(cd "$1" && pwd)"
repository="$(cd "$scripts/../.." && pwd)"
database="$scripts/../build/own.sqlite"

python3 "$repository/scripts/data/build.py"
cp "$repository/db/yoibi.sqlite" "$database"
python3 "$scripts/own_photos.py" "$database"
python3 "$scripts/landing_list.py" \
    --database "$database" --list "$scripts/../build/landing.txt" --credits "$out/credits.tsv"
"$scripts/build_app.sh" simulator "$database"
SCREENS_LIST="$scripts/../build/landing.txt" "$scripts/screens.sh" "$out" "${2:-}"
