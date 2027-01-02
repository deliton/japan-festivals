#!/usr/bin/env bash
set -uo pipefail

cd "$(dirname "$0")/../.." || exit 1

build() {
    echo "Building: $1"
    exit 1
}

before="${VERCEL_GIT_PREVIOUS_SHA:-}"
[ -n "$before" ] || build "no earlier deployment to compare with"
git cat-file -e "$before^{commit}" 2>/dev/null || build "the last deployment, $before, is not in this copy of the history"
[ "$(git rev-parse "$before^{commit}")" != "$(git rev-parse HEAD)" ] || build "someone asked for this commit again"

unused=()
while IFS= read -r path; do
    unused+=(":(exclude,glob)$path")
done < scripts/data/unused_by_site.txt
[ "${#unused[@]}" -gt 0 ] || build "the list of unused files is empty"

git diff --quiet "$before" HEAD -- . "${unused[@]}" || build "the site changed since $before"
echo "Skipping: nothing the site uses changed since $before"
