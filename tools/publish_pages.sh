#!/bin/sh
# Refresh the public GitHub Pages copy (gh-pages branch) from main: game files only, no tools or README.
# Builds a new commit on top of the existing gh-pages branch, so a normal (fast-forward) push is enough.
set -e
cd "$(dirname "$0")/.."
git fetch -q origin gh-pages
git checkout -q -B gh-pages FETCH_HEAD
git rm -rq --ignore-unmatch . >/dev/null
git checkout main -- .
python3 tools/stamp_build.py . && git add index.html ./*.js
git rm -rq --cached --ignore-unmatch tools README.md >/dev/null
touch .nojekyll && git add .nojekyll
if git diff --cached --quiet; then echo "No changes to publish"; else git commit -qm "Publish the game with GitHub Pages"; git push -q origin gh-pages; fi
git checkout -q -f main
echo "Published: https://2cmkv64jjh-code.github.io/atlantic-world/"
