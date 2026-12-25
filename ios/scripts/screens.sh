#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
out="${1:?usage: screens.sh <folder>}"
wanted="${2:-}"
device_type="${DEVICE:-iPhone 16}"
app="$root/build/simulator/Build/Products/Debug-iphonesimulator/Yoibi.app"
bundle="$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$app/Info.plist")"
common=(-today 2027-10-05 -samplePlaces YES -AppleLanguages "(ja)" -AppleLocale ja_JP)
mkdir -p "$out"
DEVELOPER_DIR="$("$root/scripts/find_xcode.sh")"
export DEVELOPER_DIR

device="$(xcrun simctl create yoibi-screens "$device_type")"
trap 'xcrun simctl shutdown "$device" >/dev/null 2>&1; xcrun simctl delete "$device"' EXIT
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b >/dev/null
xcrun simctl status_bar "$device" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3
xcrun simctl install "$device" "$app"

shoot() {
    local name="$1" look="$2" size="$3" pause="$4" running
    shift 4
    if [ -n "$wanted" ] && [[ ! "$name" =~ $wanted ]]; then return; fi
    xcrun simctl ui "$device" appearance "$look"
    xcrun simctl ui "$device" content_size "$size"
    xcrun simctl launch --terminate-running-process "$device" "$bundle" "${common[@]}" "$@" >/dev/null
    sleep "$pause"
    xcrun simctl io "$device" screenshot --type=png "$out/$name.png" >/dev/null 2>&1
    running="$(xcrun simctl spawn "$device" launchctl list)"
    if [[ "$running" != *"$bundle"* ]]; then
        echo "error: the app is not running after $name" >&2
        return 1
    fi
    echo "$name"
}

while IFS='|' read -r name look size pause arguments; do
    [ -n "$name" ] || continue
    read -r -a extra <<<"$arguments"
    shoot "$name" "$look" "$size" "$pause" ${extra[@]+"${extra[@]}"} </dev/null
done <"$root/scripts/screens.txt"
