#!/bin/sh
# usage: scripts/set-vault.sh 0xVAULT   — writes the TermVault address into brand.js and redeploys
set -e; cd "$(dirname "$0")/.."
sed -i '' "s|vault:'[^']*'|vault:'$1'|" public/brand.js
npx wrangler deploy
