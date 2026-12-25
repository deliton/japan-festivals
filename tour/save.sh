set -euo pipefail
raw="$1" store="$2"
swiftc -O tour/shrink.swift -o shrink
mkdir -p "$store/build/out"
rm -f "$store"/build/out/*
find "$raw" -name '*.mp4' | while read -r video; do
    name="$(basename "$video")"
    rate=1500000
    [ "$name" = warm.mp4 ] && rate=4000000
    ./shrink "$video" "$store/build/out/$name" "$rate" </dev/null
done
find "$raw" -name '*.txt' -size -200k -exec cp {} "$store/build/out/" \;

cd "$store"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
rm -f build/out/*.sb-*
git add -f build/out
git commit -qm "Keep the recordings of the onboarding"
ls -lh build/out
git push -q origin HEAD:feature/onboarding-video
