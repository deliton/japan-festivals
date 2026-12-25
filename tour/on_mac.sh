#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
mkdir -p build ios/build
arch="$(uname -m)"
python3 scripts/data/build.py
python3 ios/scripts/sample_db.py --source db/yoibi.sqlite --out ios/build/sample.sqlite
xcodebuild build-for-testing -project tour/Tour.xcodeproj -scheme Tour -destination "generic/platform=iOS Simulator" \
    -derivedDataPath build/tour ARCHS="$arch" >build/tour.log 2>&1 || { grep -E "error: " build/tour.log | sort -u; exit 1; }
xcodebuild build -project ios/Yoibi.xcodeproj -scheme Yoibi -configuration Release \
    -destination "generic/platform=iOS Simulator" -derivedDataPath build/app ARCHS="$arch" CODE_SIGNING_ALLOWED=NO \
    YOIBI_DATABASE="$PWD/ios/build/sample.sqlite" >build/app.log 2>&1 || { grep -E "error: " build/app.log | sort -u; exit 1; }
bash tour/record.sh
ls -lh build/out
