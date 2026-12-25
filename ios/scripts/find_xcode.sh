#!/usr/bin/env bash
set -euo pipefail

if [ -n "${DEVELOPER_DIR:-}" ]; then
    echo "$DEVELOPER_DIR"
    exit 0
fi
if xcodebuild -version >/dev/null 2>&1; then
    xcode-select -p
    exit 0
fi

while IFS= read -r app; do
    if DEVELOPER_DIR="$app/Contents/Developer" xcodebuild -version >/dev/null 2>&1; then
        echo "$app/Contents/Developer"
        exit 0
    fi
done < <(
    find /Applications -maxdepth 1 -name 'Xcode.app'
    find /Applications -maxdepth 1 -name 'Xcode[-_][0-9]*.app' | sort -rV
    find /Applications -maxdepth 1 -name 'Xcode*.app' | sort -rV
)

echo "error: Xcode is not ready. Install it and open it once" >&2
exit 1
