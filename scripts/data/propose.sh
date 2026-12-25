#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
bot="41898282+github-actions[bot]@users.noreply.github.com"
body=build/refresh/pull-request.md
title="Festival dates of $(TZ=Asia/Tokyo date +%F)"

if [[ -n "$(git status --porcelain -- . ':!data/catalog')" ]]; then
    echo "::error::The update may only change data/catalog." >&2
    exit 1
fi
if [[ -z "$(git status --porcelain)" ]]; then
    echo "::error::Nothing changed by itself, and something is left for a person. See the summary of this run." >&2
    exit 1
fi

gh auth setup-git
if git fetch --quiet --depth 1 origin "refs/heads/$BRANCH:refs/remotes/origin/$BRANCH" 2>/dev/null; then
    if [[ "$(git log -1 --format=%ae "origin/$BRANCH")" != "$bot" ]]; then
        echo "::error::Somebody added a commit to $BRANCH. Merge or close that pull request first." >&2
        exit 1
    fi
fi

git switch --quiet --force-create "$BRANCH"
git add data/catalog
git -c user.name="github-actions[bot]" -c user.email="$bot" commit --quiet --message "$title"

number="$(gh pr list --head "$BRANCH" --base main --state open --json number --jq '.[0].number // empty')"
if [[ -n "$number" ]]; then
    gh pr edit "$number" --title "$title" --body-file "$body"
fi
git push --quiet --force origin "$BRANCH"
if [[ -z "$number" ]]; then
    options=()
    if [[ "$DRAFT" == "true" ]]; then
        options+=(--draft)
    fi
    gh pr create --base main --head "$BRANCH" --title "$title" --body-file "$body" "${options[@]}"
elif [[ "$DRAFT" == "true" ]]; then
    gh pr ready "$number" --undo
else
    gh pr ready "$number"
fi
