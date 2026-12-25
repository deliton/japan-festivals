#!/usr/bin/env bash
set -euo pipefail

usage="usage: build_app.sh <simulator|device> <database file>"
target="${1:?$usage}"
database="$(cd "$(dirname "${2:?$usage}")" && pwd)/$(basename "$2")"
cd "$(dirname "${BASH_SOURCE[0]}")/.."
mkdir -p build
DEVELOPER_DIR="$(scripts/find_xcode.sh)"
export DEVELOPER_DIR

case "$target" in
simulator) options=(-configuration Debug -destination "generic/platform=iOS Simulator" ARCHS="$(uname -m)") ;;
device) options=(-configuration Release -destination "generic/platform=iOS") ;;
*)
    echo "$usage" >&2
    exit 2
    ;;
esac

if ! xcodebuild build \
    -project Yoibi.xcodeproj -scheme Yoibi -derivedDataPath "build/$target" "${options[@]}" \
    CODE_SIGNING_ALLOWED=NO COMPILER_INDEX_STORE_ENABLE="${INDEX_STORE:-NO}" YOIBI_DATABASE="$database" \
    >"build/$target.log" 2>&1; then
    { grep -E "(error|warning): " "build/$target.log" || true; } | sort -u | sed -n 1,150p
    tail -30 "build/$target.log"
    exit 1
fi
echo "built for $target, the log is in ios/build/$target.log"
