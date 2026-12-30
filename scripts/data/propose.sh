#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
bot="41898282+github-actions[bot]@users.noreply.github.com"
body=build/refresh/pull-request.md
title="$HEADLINE, $(TZ=Asia/Tokyo date +%F)"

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

if [[ "$NEWS" != "true" ]]; then
    if [[ -n "$number" && "$PARTIAL" == "true" ]]; then
        echo "::warning::A page behind the open pull request was not read, so it stays as it is."
    elif [[ -n "$number" ]]; then
        gh pr close "$number" --delete-branch --comment "This run found nothing of this kind to change."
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
    address="$(gh pr create --base main --head "$BRANCH" --title "$title" --body-file "$body" "${options[@]}")"
    number="${address##*/}"
elif [[ "$DRAFT" == "true" ]]; then
    gh pr ready "$number" --undo
else
    gh pr ready "$number"
fi
echo "number=$number" >> "$GITHUB_OUTPUT"
