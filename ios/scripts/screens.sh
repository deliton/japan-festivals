#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
out="${1:?usage: screens.sh <folder> [names]}"
wanted="${2:-}"
device_type="${DEVICE:-iPhone 16}"
app="$root/build/simulator/Build/Products/Debug-iphonesimulator/Yoibi.app"
bundle="$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$app/Info.plist")"
list="${SCREENS_LIST:-$root/scripts/screens.txt}"
places="三宮:34.6946:135.1955,岸和田:34.4599:135.3777,天王寺:34.6473:135.5139"
common=(-photos "$root/../public" -today 2027-10-05 -places "$places" -AppleLanguages "(ja)" -AppleLocale ja_JP)
mkdir -p "$out"
DEVELOPER_DIR="$("$root/scripts/find_xcode.sh")"
export DEVELOPER_DIR

sim() {
    perl -e 'alarm shift; exec @ARGV' "$1" xcrun simctl "${@:2}"
}

start() {
    sim 60 shutdown "$device" 2>/dev/null || true
    sim 120 boot "$device"
    sim 600 bootstatus "$device" -b >/dev/null
    sim 60 status_bar "$device" override --time 9:41 --batteryState discharging \
        --batteryLevel 100 --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4
}

shoot() {
    local name="$1" look="$2" size="$3" pause="$4" running
    shift 4
    sim 60 ui "$device" appearance "$look" || return 1
    sim 60 ui "$device" content_size "$size" || return 1
    sim 120 launch --terminate-running-process "$device" "$bundle" "${common[@]}" "$@" >/dev/null || return 1
    sleep "$((pause * ${SCREENS_PATIENCE:-1}))"
    sim 60 io "$device" screenshot --type=png "$out/$name.png" >/dev/null 2>&1 || return 1
    running="$(sim 60 spawn "$device" launchctl list)" || return 1
    if [[ "$running" != *"$bundle"* ]]; then
        echo "error: the app is not running after $name" >&2
        exit 1
    fi
    echo "$name"
}

device="$(xcrun simctl create yoibi-screens "$device_type")"
trap 'sim 60 shutdown "$device" >/dev/null 2>&1; sim 60 delete "$device"' EXIT
start
sim 300 install "$device" "$app"

while IFS='|' read -r name look size pause arguments; do
    if [[ -z "$name" ]] || [[ -n "$wanted" && ! "$name" =~ $wanted ]]; then continue; fi
    read -r -a extra <<<"${arguments/-database sample/-database $root/build/sample.sqlite}"
    picture=("$name" "$look" "$size" "$pause" ${extra[@]+"${extra[@]}"})
    if ! shoot "${picture[@]}" </dev/null; then
        echo "The simulator did not answer at $name, it starts again." >&2
        start </dev/null
        shoot "${picture[@]}" </dev/null
    fi
done <"$list"
