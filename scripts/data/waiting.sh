#!/usr/bin/env bash
set -euo pipefail

status=0
while read -r branch days; do
    limit="$(date --utc --date "$days days ago" +%FT%TZ)"
    late="$(gh pr list --head "$branch" --base main --state open --json number,createdAt \
        --jq "map(select(.createdAt < \"$limit\"))[0].number // empty")"
    if [[ -n "$late" ]]; then
        echo "::error::Pull request $late has waited for more than $days days, so the website does not show its dates."
        status=1
    fi
done <<< "feature/festival-dates-confirmed 3
feature/festival-dates-review 7
feature/festival-dates-following 7"
exit "$status"
