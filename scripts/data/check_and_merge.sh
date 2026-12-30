#!/usr/bin/env bash
set -euo pipefail

published() {
    local sha="$1" state
    for _ in $(seq 60); do
        state="$(gh api "repos/$GITHUB_REPOSITORY/commits/$sha/status" \
            --jq '[.statuses[] | select(.context == "Vercel") | .state][0] // "none"')"
        case "$state" in
        success) return ;;
        failure | error) break ;;
        esac
        sleep "${PAUSE:-20}"
    done
    echo "::error::Pull request $NUMBER was merged, and the website was not published with it: $state." >&2
    return 1
}

started() {
    local workflow="$1" sha="$2" found
    for _ in $(seq 30); do
        found="$(gh run list --workflow "$workflow" --event workflow_dispatch --commit "$sha" --limit 1 \
            --json databaseId --jq '.[0].databaseId // empty')"
        if [[ -n "$found" ]]; then
            echo "$found"
            return
        fi
        sleep 5
    done
    echo "::error::$workflow did not start." >&2
    return 1
}

sha="$(git rev-parse HEAD)"
base="$(git rev-parse HEAD^)"
gh workflow run checks.yml --ref "$BRANCH" --field base="$base"
gh workflow run ios-logic.yml --ref "$BRANCH"
for workflow in checks.yml ios-logic.yml; do
    run="$(started "$workflow" "$sha")"
    if ! gh run watch "$run" --exit-status --interval 15 > /dev/null; then
        echo "::error::$workflow failed on pull request $NUMBER." >&2
        exit 1
    fi
done
echo "The checks of pull request $NUMBER passed on $sha." >> "$GITHUB_STEP_SUMMARY"

if [[ "$MERGE" != "true" ]]; then
    echo "Pull request $NUMBER waits for a person." >> "$GITHUB_STEP_SUMMARY"
    exit 0
fi
if [[ "$(git ls-remote origin refs/heads/main | cut -f1)" != "$base" ]]; then
    echo "::warning::main changed while the checks ran. The next run renews pull request $NUMBER and tries again."
    exit 0
fi
gh pr merge "$NUMBER" --squash --delete-branch --match-head-commit "$sha"
gh workflow run checks.yml --ref main
merged="$(gh pr view "$NUMBER" --json mergeCommit --jq .mergeCommit.oid)"
{
    echo "Pull request $NUMBER was merged with the festivals of the table above."
    echo
    echo "To take some back: \`python3 scripts/data/refresh.py undo NUMBER...\` with their numbers, and a pull request."
} >> "$GITHUB_STEP_SUMMARY"
published "$merged"
echo "The website was published with it." >> "$GITHUB_STEP_SUMMARY"
