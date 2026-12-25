#!/usr/bin/env bash
set -euo pipefail

repository="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repository/ios"
mkdir -p build

stop() {
    echo "error: $1" >&2
    exit 1
}

command -v xcodebuild >/dev/null || stop "Xcode is not installed"
xcrun devicectl list devices --json-output build/devices.json >/dev/null || stop "Xcode could not list the devices"
phone="$(python3 scripts/pick_iphone.py build/devices.json)" || exit 1

team="${YOIBI_TEAM:-}"
if [ -z "$team" ]; then
    certificates="$(security find-certificate -a -c "Apple Development" -p 2>/dev/null || true)"
    subject="$(openssl x509 -noout -subject -nameopt multiline <<<"$certificates" 2>/dev/null || true)"
    team="$(sed -n 's/^ *organizationalUnitName *= *//p' <<<"$subject" | head -1)"
fi
[ -n "$team" ] || stop "no Apple Development certificate found. Sign in to Xcode, or set YOIBI_TEAM to the team ID"

if [ -z "${YOIBI_DATABASE:-}" ]; then
    YOIBI_DATABASE="$repository/db/yoibi.sqlite"
    [ ! -f "$repository/scripts/data/build.py" ] || python3 "$repository/scripts/data/build.py"
fi
[ -f "$YOIBI_DATABASE" ] || stop "the event database is missing at $YOIBI_DATABASE"

echo "Building Yoibi for the iPhone with team $team"
xcodebuild build \
    -project Yoibi.xcodeproj -scheme Yoibi -configuration Release \
    -destination "id=$phone" -derivedDataPath build/iphone -allowProvisioningUpdates \
    DEVELOPMENT_TEAM="$team" YOIBI_DATABASE="$YOIBI_DATABASE" ${YOIBI_BUNDLE_ID:+YOIBI_BUNDLE_ID="$YOIBI_BUNDLE_ID"} \
    >build/iphone.log 2>&1 || {
    grep -E "error: " build/iphone.log | sort -u | head -20 >&2
    stop "the build failed, the whole log is in ios/build/iphone.log"
}

app="build/iphone/Build/Products/Release-iphoneos/Yoibi.app"
bundle="$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$app/Info.plist")"
xcrun devicectl device install app --device "$phone" "$app" >/dev/null
xcrun devicectl device process launch --terminate-existing --device "$phone" "$bundle" >/dev/null ||
    stop "Yoibi is installed, but the iPhone did not open it. Unlock the iPhone and run this again"
echo "Yoibi is open on the iPhone"
