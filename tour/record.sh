set -uo pipefail
out="$PWD/build/out"
mkdir -p "$out"
bundle=com.delitonjunior.Yoibi
app="$PWD/build/app/Build/Products/Release-iphonesimulator/Yoibi.app"

find_device() {
    xcrun simctl list devices available --json | python3 -c 'import json,sys
d=json.load(sys.stdin)["devices"]
c=[(k,x["udid"]) for k,v in d.items() for x in v if x["name"] in sys.argv[1].split("|") and "iOS" in k]
print(sorted(c)[-1][1] if c else "")' "$1"
}

ready() {
    xcrun simctl bootstatus "$1" -b >/dev/null
    xcrun simctl location "$1" set 34.6491,134.9932
}

film() {
    local device="$1" name="$2" test="$3" access="$4"
    xcrun simctl uninstall "$device" "$bundle" || true
    xcrun simctl install "$device" "$app"
    xcrun simctl privacy "$device" "$access" location "$bundle"
    xcrun simctl spawn "$device" log stream --style compact --predicate 'eventMessage CONTAINS "METER"' >"$out/log-$name.txt" 2>/dev/null &
    local log=$!
    xcrun simctl io "$device" recordVideo --codec h264 --force "$out/$name.mp4" 2>/dev/null &
    local video=$!
    xcodebuild test-without-building -project tour/Tour.xcodeproj -scheme Tour -destination "id=$device" \
        -derivedDataPath build/tour -only-testing "Tour/Tour/$test" >"$out/test-$name.txt" 2>&1
    echo "$name $(grep -cE 'error:' "$out/test-$name.txt") errors"
    grep -E "error:" "$out/test-$name.txt" | cut -c1-300 | head -5
    kill -INT "$video"
    wait "$video" || true
    kill "$log" || true
}

pro="$(find_device "iPhone 16 Pro|iPhone 17 Pro")"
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
small="$(find_device "iPhone SE (3rd generation)")"
if [ -z "$small" ]; then
    small="$(xcrun simctl create small "iPhone SE (3rd generation)")"
fi
ready "$small"
film "$small" small testEnglish grant
cat "$out"/log-*.txt | grep METER | sed 's/.*METER/METER/'
