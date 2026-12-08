#!/bin/sh
# usage: scripts/set-ca.sh 0xTOKEN   — writes the token CA into brand.js and redeploys
set -e; cd "$(dirname "$0")/.."
sed -i '' "s|ca:'[^']*'|ca:'$1'|" public/brand.js
npx wrangler deploy
git add -A && git commit -qm "Token CA" && git push -q && git subtree push --prefix public origin gh-pages
