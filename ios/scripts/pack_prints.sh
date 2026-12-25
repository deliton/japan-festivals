#!/usr/bin/env bash
set -euo pipefail

run="${1:?usage: pack_prints.sh <run id> <folder>}"
out="${2:?usage: pack_prints.sh <run id> <folder>}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out/design" "$out/landing"

gh run download "$run" --dir "$work"
rm -f "$work"/*/warm-up.png
find "$work" -path '*/screens-*/*.png' -exec sips -s format jpeg -s formatOptions 85 -Z 1300 --out "$out/design" {} + >/dev/null
find "$work" -path '*/landing-*/*.png' -exec sips -s format jpeg -s formatOptions 90 --out "$out/landing" {} + >/dev/null
find "$work" -name credits.tsv -exec cp {} "$out/landing/" \;
echo "$(find "$out" -name '*.jpg' | wc -l) pictures, $(du -sh "$out" | cut -f1)"
