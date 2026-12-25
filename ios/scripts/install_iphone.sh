#!/usr/bin/env bash
set -euo pipefail

if [ -n "${YOIBI_DATABASE:-}" ]; then
    YOIBI_DATABASE="$(cd "$(dirname "$YOIBI_DATABASE")" && pwd)/$(basename "$YOIBI_DATABASE")"
fi
repository="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repository/ios"
mkdir -p build

stop() {
    echo "error: $1" >&2
    exit 1
}

xcodebuild -version >/dev/null 2>&1 ||
    stop "Xcode is not ready. Install it, or run: sudo xcode-select -s /Applications/Xcode.app"
xcrun devicectl list devices --json-output build/devices.json >/dev/null || stop "Xcode could not list the devices"
phone="$(python3 scripts/pick_iphone.py build/devices.json)" || exit 1

teams="${YOIBI_TEAM:-}"
if [ -z "$teams" ]; then
    certificates="$(security find-certificate -a -c "Apple Development" -p 2>/dev/null || true)"
    teams="$(python3 scripts/signing_teams.py <<<"$certificates")" || exit 1
fi

if [ -z "${YOIBI_DATABASE:-}" ]; then
    YOIBI_DATABASE="$repository/db/yoibi.sqlite"
    [ ! -f "$repository/scripts/data/build.py" ] || python3 "$repository/scripts/data/build.py"
fi
[ -f "$YOIBI_DATABASE" ] || stop "the event database is missing at $YOIBI_DATABASE"

build() {
    echo "Building Yoibi for the iPhone with team $1"
    xcodebuild build \
        -project Yoibi.xcodeproj -scheme Yoibi -configuration Release \
        -destination "id=$phone" -derivedDataPath build/iphone -allowProvisioningUpdates \
        SWIFT_TREAT_WARNINGS_AS_ERRORS=NO GCC_TREAT_WARNINGS_AS_ERRORS=NO \
        DEVELOPMENT_TEAM="$1" YOIBI_DATABASE="$YOIBI_DATABASE" \
        ${YOIBI_BUNDLE_ID:+YOIBI_BUNDLE_ID="$YOIBI_BUNDLE_ID"} >build/iphone.log 2>&1
}

built=""
for team in $teams; do
    if build "$team"; then
        built="$team"
        break
    fi
    { grep -E "error: " build/iphone.log || true; } | sort -u | sed -n 1,20p >&2
done
[ -n "$built" ] || stop "the build failed, the whole log is in ios/build/iphone.log"

app="build/iphone/Build/Products/Release-iphoneos/Yoibi.app"
bundle="$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$app/Info.plist")"
xcrun devicectl device install app --device "$phone" "$app" >/dev/null
xcrun devicectl device process launch --terminate-existing --device "$phone" "$bundle" >/dev/null ||
    stop "Yoibi is installed, but the iPhone did not open it. Unlock the iPhone, or trust the developer in
Settings, General, VPN & Device Management, and open Yoibi there"
echo "Yoibi is open on the iPhone"
