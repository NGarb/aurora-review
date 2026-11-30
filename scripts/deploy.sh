#!/bin/sh
# Deploy the live site (GitHub Pages) from committed, pushed code only.
# This way the live site always matches what's on GitHub, so `npm run dev`
# from the repo gives the same app as the link.
set -eu

cd "$(dirname "$0")/.."

branch=$(git rev-parse --abbrev-ref HEAD)
[ "$branch" = main ] || { echo "Deploy from main only (you're on $branch)."; exit 1; }

[ -z "$(git status --porcelain)" ] || { echo "Uncommitted changes. Commit and push first."; git status --short; exit 1; }

git fetch -q origin
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || {
  echo "Local main and GitHub main differ. Push (or pull) first."; exit 1; }

npm test
npm run build

sha=$(git rev-parse --short HEAD)
tmp=$(mktemp -d)
trap 'git worktree remove --force "$tmp" 2>/dev/null || true' EXIT

git worktree add -q --detach "$tmp" origin/gh-pages
find "$tmp" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$tmp"/
(
  cd "$tmp"
  git add -A
  if git diff --cached --quiet; then
    echo "Live site already matches $sha. Nothing to deploy."
  else
    git commit -q -m "Deploy build of $sha"
    git push -q origin HEAD:gh-pages
    echo "Deployed $sha. GitHub Pages takes a minute or two to update."
  fi
)
