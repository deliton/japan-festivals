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

gh auth setup-git
published="$(git ls-remote origin "refs/heads/$BRANCH" | cut -f1)"
if [[ -n "$published" ]]; then
    git fetch --quiet --depth 1 origin "$published"
    if [[ "$(git log -1 --format=%ae "$published")" != "$bot" ]]; then
        echo "::error::Somebody added a commit to $BRANCH. Merge that pull request, or close it and delete the branch." >&2
        exit 1
    fi
fi
number="$(gh pr list --head "$BRANCH" --base main --state open --json number,isCrossRepository \
    --jq 'map(select(.isCrossRepository | not))[0].number // empty')"

if [[ "$NEWS" != "true" || -z "$(git status --porcelain)" ]]; then
    if [[ -n "$number" && "$PARTIAL" == "true" ]]; then
        echo "::warning::Some pages were not read, so the open pull request stays as it is."
    elif [[ -n "$number" ]]; then
        gh pr close "$number" --delete-branch --comment "This run read every page that was due and found nothing to change."
    fi
    if [[ "$NEWS" == "true" ]]; then
        echo "::error::Nothing to change by itself, and something is left for a person. See the summary of this run." >&2
        exit 1
    fi
    exit 0
fi

git switch --quiet --force-create "$BRANCH"
git add data/catalog
git -c user.name="github-actions[bot]" -c user.email="$bot" commit --quiet --message "$title"
if [[ -n "$number" ]]; then
    gh pr edit "$number" --title "$title" --body-file "$body"
fi
git push --quiet --force-with-lease="refs/heads/$BRANCH:$published" origin "$BRANCH"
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
