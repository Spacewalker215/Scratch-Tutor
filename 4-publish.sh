#!/bin/bash
# Builds the editor and puts it on the live site (the gh-pages branch). Your own branch is left alone.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")"

if [ -z "$SCRATCH_SRC_HOME" ]; then
    echo "Error: SCRATCH_SRC_HOME is not set. Open this project in its Codespace or dev container."
    exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
    echo "There are changes that haven't been committed yet. Run ./6-commit.sh \"What you changed\" first."
    exit 1
fi

./1-test.sh
./0-setup.sh
./2-build.sh

echo "Preparing the live site"
SITE="$(mktemp -d)"
trap 'git worktree remove --force "$SITE" 2>/dev/null || true' EXIT
git fetch origin gh-pages
git worktree add --force --detach "$SITE" origin/gh-pages

rm -rf "$SITE/scratch"
cp -r "$SCRATCH_SRC_HOME/scratch-gui/build" "$SITE/scratch"
find "$SITE/scratch" -name '*.map' -delete
cp README.md LICENSE "$SITE/" # the README is the front page of the site

git -C "$SITE" add --all --force
if git -C "$SITE" diff --cached --quiet; then
    echo "The live site is already up to date"
    exit 0
fi
git -C "$SITE" -c core.hooksPath=/dev/null commit --quiet -m "Updated site"
git -C "$SITE" push origin HEAD:gh-pages
echo "Published. The live site updates in a minute or two."
