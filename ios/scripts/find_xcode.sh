#!/usr/bin/env bash
set -euo pipefail

if [ -n "${DEVELOPER_DIR:-}" ]; then
    echo "$DEVELOPER_DIR"
elif xcodebuild -version >/dev/null 2>&1; then
    xcode-select -p
else
    newest="$(find /Applications -maxdepth 1 -name 'Xcode*.app' | sort -V | tail -1)"
    if [ -z "$newest" ] || ! DEVELOPER_DIR="$newest/Contents/Developer" xcodebuild -version >/dev/null 2>&1; then
        echo "error: Xcode is not ready. Install it and open it once" >&2
        exit 1
    fi
    echo "$newest/Contents/Developer"
fi
