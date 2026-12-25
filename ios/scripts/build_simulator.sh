#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
database="${1:?usage: build_simulator.sh <database file>}"
mkdir -p build

xcodebuild build \
    -project Yoibi.xcodeproj -scheme Yoibi -configuration Debug \
    -destination "generic/platform=iOS Simulator" -derivedDataPath build/simulator \
    ARCHS=arm64 CODE_SIGNING_ALLOWED=NO COMPILER_INDEX_STORE_ENABLE="${INDEX_STORE:-NO}" YOIBI_DATABASE="$database" \
    >build/xcodebuild.log 2>&1 || {
    grep -E "(error|warning): " build/xcodebuild.log | sort -u | head -150
    tail -30 build/xcodebuild.log
    exit 1
}
echo "built build/simulator/Build/Products/Debug-iphonesimulator/Yoibi.app"
