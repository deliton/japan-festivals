#!/usr/bin/env bash
set -euo pipefail

title="Festival dates: questions for a person"
body=build/refresh/questions.md
number="$(gh issue list --state open --author "app/github-actions" --limit 100 --json number,title \
    --jq "map(select(.title == \"$title\"))[0].number // empty")"

if [[ "$QUESTIONS" == "true" && -n "$number" ]]; then
    gh issue edit "$number" --body-file "$body"
elif [[ "$QUESTIONS" == "true" ]]; then
    gh issue create --title "$title" --body-file "$body"
elif [[ -n "$number" && "$PARTIAL" != "true" ]]; then
    gh issue close "$number" --comment "Every question was answered."
fi
