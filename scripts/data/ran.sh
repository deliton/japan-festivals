#!/usr/bin/env bash
set -euo pipefail

limit="$(date --utc --date "2 days ago" +%FT%TZ)"
last="$(gh run list --workflow dates.yml --branch main --limit 1 --json createdAt --jq '.[0].createdAt // ""')"
if [[ "$last" < "$limit" ]]; then
    echo "::error::The festival pages were last read on ${last:-no day}. GitHub did not start the daily run of dates.yml."
    exit 1
fi
