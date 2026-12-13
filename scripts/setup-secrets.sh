#!/bin/bash
set -e
cd "$(dirname "$0")/.."
node scripts/keys.mjs b64 | npx wrangler secret put SESSION_ENCRYPTION_KEY --env production >/dev/null
node scripts/keys.mjs hex | npx wrangler secret put HMAC_SECRET --env production >/dev/null
node scripts/keys.mjs atproto | npx wrangler secret put ATPROTO_CLIENT_PRIVATE_KEY --env production >/dev/null
node scripts/keys.mjs vapid > .vapid.tmp
node -e "console.log(JSON.stringify(JSON.parse(require('fs').readFileSync('.vapid.tmp','utf8')).private))" | npx wrangler secret put VAPID_PRIVATE_JWK --env production >/dev/null
node -e "console.log(JSON.parse(require('fs').readFileSync('.vapid.tmp','utf8')).public)" > .vapid-public.txt
rm -f .vapid.tmp
echo "Secretos creados. Clave pública VAPID guardada en .vapid-public.txt (no es secreta)."
