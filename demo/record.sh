set -euo pipefail
udid="$(xcrun simctl list devices available --json | python3 -c 'import json,sys
d=json.load(sys.stdin)["devices"]
c=[(k,x["udid"]) for k,v in d.items() for x in v if x["name"]=="iPhone 16 Pro" and "iOS" in k]
print(sorted(c)[-1][1])')"
xcrun simctl bootstatus "$udid" -b
xcrun simctl status_bar "$udid" override --time "19:30" --batteryState charged --batteryLevel 100
xcrun simctl install "$udid" build/Demo.app
sleep 15
run() {
    local name="$1" seconds="$2"
    shift 2
    xcrun simctl spawn "$udid" log stream --style compact --predicate 'eventMessage CONTAINS "METER"' > "build/log-$name.txt" &
    local log=$!
    xcrun simctl io "$udid" recordVideo --codec h264 --force "build/$name.mp4" &
    local rec=$!
    sleep 2
    env "$@" xcrun simctl launch "$udid" demo.onboarding
    sleep "$seconds"
    kill -INT "$rec"
    wait "$rec" || true
    kill "$log" || true
    xcrun simctl terminate "$udid" demo.onboarding || true
}
run warm 6 SIMCTL_CHILD_DEMO=denied
run full 36 SIMCTL_CHILD_DEMO=full
run denied 14 SIMCTL_CHILD_DEMO=denied SIMCTL_CHILD_DEMO_WAIT=3 SIMCTL_CHILD_DEMO_LANG=en
xcrun simctl spawn "$udid" defaults write com.apple.Accessibility ReduceMotionEnabled -bool true
xcrun simctl shutdown "$udid"
xcrun simctl bootstatus "$udid" -b
sleep 8
SIMCTL_CHILD_DEMO=denied SIMCTL_CHILD_DEMO_WAIT=6 xcrun simctl launch "$udid" demo.onboarding
sleep 4
xcrun simctl io "$udid" screenshot build/still-1.png
sleep 5
xcrun simctl io "$udid" screenshot build/still-2.png
