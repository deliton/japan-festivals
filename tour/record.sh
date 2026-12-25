set -uo pipefail
out="$PWD/build/out"
mkdir -p "$out"
bundle=com.delitonjunior.Yoibi
app="$PWD/build/app/Build/Products/Release-iphonesimulator/Yoibi.app"

make_device() {
    local type
    for type in "$@"; do
        xcrun simctl create "yoibi-tour" "$type" 2>/dev/null && return
    done
    echo "none of these simulators can be made: $*" >&2
    exit 1
}

ready() {
    xcrun simctl bootstatus "$1" -b >/dev/null
    xcrun simctl location "$1" set 34.7025,135.4959
}

film() {
    local device="$1" name="$2" test="$3" access="$4"
    [ -z "${TOUR:-}" ] || [ "$TOUR" = "$name" ] || return 0
    xcrun simctl uninstall "$device" "$bundle" || true
    xcrun simctl install "$device" "$app"
    xcrun simctl privacy "$device" "$access" location "$bundle"
    xcrun simctl spawn "$device" log stream --style compact --predicate 'eventMessage BEGINSWITH "METER "' >"$out/log-$name.txt" 2>/dev/null &
    local log=$!
    xcrun simctl io "$device" recordVideo --codec hevc --force "$out/$name.mp4" 2>/dev/null &
    local video=$!
    xcodebuild test-without-building -project tour/Tour.xcodeproj -scheme Tour -destination "id=$device" \
        -derivedDataPath build/tour -only-testing "Tour/Tour/$test" >"$out/test-$name.txt" 2>&1
    echo "$name $(grep -cE 'error:' "$out/test-$name.txt") errors"
    grep -E "error:" "$out/test-$name.txt" | cut -c1-300 | head -5
    kill -INT "$video"
    wait "$video" || true
    kill "$log" || true
}

pro="$(make_device "iPhone 16 Pro" "iPhone 17 Pro" "iPhone 18 Pro")"
small="$(make_device "iPhone SE (3rd generation)" "iPhone 16e" "iPhone 17e")"
trap 'xcrun simctl shutdown "$pro"; xcrun simctl shutdown "$small"; xcrun simctl delete "$pro" "$small"' EXIT
ready "$pro"
film "$pro" warm testEnglish grant
film "$pro" full testFull grant
film "$pro" denied testDenied revoke
xcrun simctl ui "$pro" appearance dark
film "$pro" dark testQuick grant
xcrun simctl ui "$pro" appearance light
xcrun simctl ui "$pro" content_size accessibility-extra-large
film "$pro" large testQuick grant
xcrun simctl ui "$pro" content_size large
xcrun simctl spawn "$pro" defaults write com.apple.Accessibility ReduceMotionEnabled -bool true
xcrun simctl shutdown "$pro"
ready "$pro"
film "$pro" still testQuick grant
xcrun simctl shutdown "$pro"
ready "$small"
film "$small" small testEnglish grant
cat "$out"/log-*.txt | grep METER | sed 's/.*METER/METER/'
