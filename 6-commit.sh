#!/bin/bash
# Commits everything and pushes it, using exactly the message you give and nothing else.
#
#   ./6-commit.sh "Updated packages"
set -e
cd "$(dirname "${BASH_SOURCE[0]}")"

MESSAGE="$1"
if [ -z "$MESSAGE" ] || [ $# -ne 1 ]; then
    echo "Usage: ./6-commit.sh \"Short message\""
    exit 1
fi
if [ "$(printf '%s' "$MESSAGE" | wc -l)" -ne 0 ] || [ ${#MESSAGE} -gt 72 ]; then
    echo "Keep the message to one short line (72 characters or fewer)."
    exit 1
fi

git add --all
if git diff --cached --quiet; then
    echo "Nothing to commit"
    exit 0
fi

# This repo is public, so stop if something that looks like an API key is about to be added.
if git diff --cached | grep -E '^\+' | grep -qE '(^|[^A-Za-z0-9_])sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}'; then
    echo "Stopped: one of these changes looks like it contains an API key. Take it out and try again."
    git reset --quiet
    exit 1
fi

git commit --quiet -m "$MESSAGE"

# Tools can add lines to a commit message on their own. Put it back to just the message if that happened.
if [ "$(git log -1 --format=%B)" != "$MESSAGE" ]; then
    git -c core.hooksPath=/dev/null commit --quiet --amend -m "$MESSAGE"
fi

git push --set-upstream origin HEAD
git log -1 --stat --format='%h %s'
