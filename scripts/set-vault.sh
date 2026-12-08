#!/bin/sh
# usage: scripts/set-vault.sh 0xVAULT — writes the TermVault address into brand.js, deploys to Cloudflare and to termhl.xyz (GitHub Pages)
set -e; cd "$(dirname "$0")/.."
sed -i '' "s|vault:'[^']*'|vault:'$1'|" public/brand.js
npx wrangler deploy
git add -A && git commit -qm "Vault address $1" && git push -q && git subtree push --prefix public origin gh-pages
