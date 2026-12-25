#!/usr/bin/env bash
set -euo pipefail

run="${1:?usage: save_prints.sh <run id> <branch>}"
branch="${2:?usage: save_prints.sh <run id> <branch>}"

if [[ ! "$run" =~ ^[0-9]+$ ]]; then
    echo "The run is a number, as in the address of the run." >&2
    exit 1
fi
if [[ "$branch" != "feature/ios-screens" ]]; then
    echo "Pictures are only saved in feature/ios-screens." >&2
    exit 1
fi

commit="$(gh api "repos/{owner}/{repo}/actions/runs/$run" --jq .head_sha)"
if ! gh api "repos/{owner}/{repo}/contents/ios/scripts/own_photos.py?ref=$commit" --silent; then
    echo "The pictures of this run may show photos that have to stay on the site of their owner." >&2
    exit 1
fi

whole="$(gh api "repos/{owner}/{repo}/actions/runs/$run/jobs?per_page=100" --jq '
    [.jobs[] | select(.name | test("^(Screens|Landing page pictures) \\(|^All pictures"))]
    | length > 0 and all(.[]; .conclusion == "success")')"
if [[ "$whole" != "true" ]]; then
    echo "Some pictures of this run are missing, so nothing is saved." >&2
    exit 1
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
gh run download "$run" --name yoibi-prints --dir "$work/prints"

gh auth setup-git
git fetch --quiet --depth 1 origin "refs/heads/$branch"
git worktree add --quiet --detach "$work/branch" FETCH_HEAD
rm -rf "$work/branch/prints"
for part in design landing; do
    mkdir -p "$work/branch/prints/$part"
    cp "$work/prints/$part"/*.jpg "$work/branch/prints/$part/"
done
cp "$work/prints/landing/credits.tsv" "$work/branch/prints/landing/"

cd "$work/branch"
git add --all prints
if git diff --cached --quiet; then
    echo "The branch already has these pictures."
    exit 0
fi
git -c user.name="github-actions[bot]" \
    -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit --quiet --message "Save the pictures of run $run"
git push --quiet origin "HEAD:refs/heads/$branch"
echo "$(find prints -name '*.jpg' | wc -l) pictures in $branch"
