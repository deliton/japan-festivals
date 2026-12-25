set -euo pipefail
raw="$1" store="$2"
mkdir -p "$store/build/out"
find "$raw" -name '*.mp4' -size -40M -exec cp {} "$store/build/out/" \;
find "$raw" -name '*.txt' -size -200k -exec cp {} "$store/build/out/" \;

cd "$store"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
rm -f build/out/*.sb-*
git add -f build/out
git commit -qm "Keep the recordings of the onboarding"
ls -lh build/out
git push -q origin HEAD:feature/onboarding-video
