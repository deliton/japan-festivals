#!/usr/bin/env bash
set -euo pipefail

repository="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
database="$repository/db/yoibi.sqlite"
bundle="${YOIBI_BUNDLE_ID:-com.delitonjunior.Yoibi.dev}"
pause="${YOIBI_PAUSE:-5}"
said=""
phone=""
team="${YOIBI_TEAM:-}"
cd "$repository/ios"
mkdir -p build

stop() {
    echo "error: $1" >&2
    exit 1
}

say() {
    [ "$1" = "$said" ] || echo "$1"
    said="$1"
}

wait_until() {
    local tries="${YOIBI_TRIES:-$1}"
    shift
    while ! "$@"; do
        tries=$((tries - 1))
        [ "$tries" -gt 0 ] || return 1
        sleep "$pause"
    done
}

find_phone() {
    local code=0
    if ! xcrun devicectl list devices --json-output build/devices.json >build/devices.log 2>&1; then
        say "Xcode does not list the devices yet: $(tail -1 build/devices.log)"
        return 1
    fi
    phone="$(python3 scripts/pick_iphone.py build/devices.json 2>build/advice.txt)" || code=$?
    [ "$code" -ne 0 ] || return 0
    say "$(cat build/advice.txt)"
    [ "$code" -ne 3 ] || xcrun devicectl manage pair --device "$phone" >/dev/null 2>&1 || true
    return 1
}

list_teams() {
    defaults export com.apple.dt.Xcode - >build/xcode.plist 2>/dev/null || true
    { security find-certificate -a -c "Apple Development" -p 2>/dev/null || true; } |
        python3 scripts/signing_teams.py build/xcode.plist >build/teams.txt && return 0
    ask_account
    return 1
}

ask_account() {
    local words="Sign in with your Apple account in Xcode: Settings, Accounts, the + button. This goes on by itself."
    [ "$said" = "$words" ] || open -a "${DEVELOPER_DIR%/Contents/Developer}" || true
    say "$words"
}

choose_team() {
    local answer=""
    team="$(awk -F '\t' '$2 == "individual" || $2 == "free" { print $1; exit }' build/teams.txt)"
    [ -z "$team" ] || return 0
    { : </dev/tty; } 2>/dev/null || stop "choose the team that signs with YOIBI_TEAM=<team>: $(tr '\t\n' '  ' <build/teams.txt)"
    echo "Which team signs Yoibi on this iPhone?"
    awk -F '\t' '{ print NR ". " $3 " (" $1 ")" }' build/teams.txt
    while [ -z "$team" ]; do
        read -r -p "Number: " answer </dev/tty
        team="$(awk -F '\t' -v line="$answer" 'NR == line { print $1 }' build/teams.txt)"
    done
}

build() {
    xcodebuild build \
        -project Yoibi.xcodeproj -scheme Yoibi -configuration Release \
        -destination "id=$phone" -destination-timeout 300 -derivedDataPath build/iphone \
        -allowProvisioningUpdates -allowProvisioningDeviceRegistration \
        SWIFT_TREAT_WARNINGS_AS_ERRORS=NO GCC_TREAT_WARNINGS_AS_ERRORS=NO \
        DEVELOPMENT_TEAM="$team" YOIBI_DATABASE="$database" YOIBI_BUNDLE_ID="$bundle" >build/iphone.log 2>&1 && return 0
    { grep -iE "error|reason:" build/iphone.log || true; } | tail -40 >build/reasons.txt
    if grep -qiE "no accounts|no account for team|session has expired|log in to|sign in" build/reasons.txt; then
        ask_account
    elif grep -qiE "is locked|unlock|find a (device|destination)|not (available|connected|paired)|preparing|developer mode" \
        build/reasons.txt; then
        say "Unlock the iPhone and keep it connected. The build starts again by itself."
    else
        { grep -E "error: " build/iphone.log || true; } | sort -u | sed -n 1,20p >&2
        stop "the build failed, the whole log is in $repository/ios/build/iphone.log"
    fi
    return 1
}

install() {
    xcrun devicectl device install app --device "$phone" \
        build/iphone/Build/Products/Release-iphoneos/Yoibi.app >build/install.log 2>&1 && return 0
    if grep -qiE "maximum number|ApplicationVerificationFailed|MismatchedApplicationIdentifier" build/install.log; then
        stop "the iPhone refused the app: $(tail -5 build/install.log)"
    fi
    say "Unlock the iPhone and keep it unlocked. It said: $(tail -1 build/install.log)"
    return 1
}

launch() {
    xcrun devicectl device process launch --terminate-existing --device "$phone" "$bundle" >build/launch.log 2>&1 &&
        return 0
    say "Yoibi is installed. Unlock the iPhone. If it does not trust the developer yet: Settings, General,
VPN & Device Management, tap your Apple account, Trust."
    return 1
}

DEVELOPER_DIR="$(scripts/find_xcode.sh)"
export DEVELOPER_DIR
wait_until 180 find_phone || stop "no iPhone was ready after 15 minutes"
if [ -z "$team" ]; then
    said=""
    wait_until 180 list_teams || stop "Xcode has no Apple account after 15 minutes"
    choose_team
fi
python3 "$repository/scripts/data/build.py" >build/data.log || stop "the festivals could not be put together"
echo "Building Yoibi for the iPhone with team $team. The first time takes some minutes."
wait_until 60 build || stop "the build did not end well, the whole log is in $repository/ios/build/iphone.log"
wait_until 60 install || stop "the iPhone did not take the app: $(tail -5 build/install.log)"
wait_until 120 launch || stop "Yoibi is installed but did not open: $(tail -5 build/launch.log)"
echo "Yoibi is open on the iPhone"
