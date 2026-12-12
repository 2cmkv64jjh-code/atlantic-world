#!/bin/sh
# Refresh the public GitHub Pages copy (gh-pages branch) from main: game files only, no tools or README.
set -e
cd "$(dirname "$0")/.."
git fetch -q origin gh-pages:refs/remotes/origin/gh-pages
git checkout -q -B gh-pages main
git rm -rq --cached tools README.md
touch .nojekyll && git add .nojekyll
git commit -qm "Publish the game with GitHub Pages"
git push -q --force-with-lease origin gh-pages
git checkout -q -f main
echo "Published: https://2cmkv64jjh-code.github.io/atlantic-world/"
