# Deploying your own instance

Mutual runs as one Cloudflare Worker with a D1 database. The free plan is enough for a small instance. Commands below deploy to production: read them before you run them.

## What you need

- A Cloudflare account and a domain you control, with its DNS on Cloudflare.
- Node.js 22.13 or later and `npm install` done.
- Your own AT Protocol DID, to be the administrator.

## 1. Configuration

```sh
cp wrangler.example.jsonc wrangler.jsonc
npx wrangler login
npx wrangler d1 create mutual-swipe
```

Check `npx wrangler d1 create --help` for the option that keeps the database in a given jurisdiction, such as the EU. Put the `database_id` it prints into `env.production.d1_databases` in `wrangler.jsonc`, and fill in `env.production`:

| Variable | Meaning |
| --- | --- |
| `HOST` | Your domain, with no scheme. The OAuth client metadata and the key set are generated from it |
| `ADMIN_DIDS` | Comma-separated DIDs allowed to use the moderation panel |
| `CONTACT_EMAIL` | Contact address shown in the legal texts. Push notifications stay off while it is empty |
| `MAX_SWIPES_PER_DAY` | Daily cap of "yes" gestures per person |
| `VAPID_PUBLIC` | Public key for push notifications (step 3) |
| `routes` | The custom domain that serves the Worker |

`wrangler.jsonc` is ignored by git on purpose: it holds your own identifiers.

## 2. First deploy

```sh
npm run deploy
```

This builds the client, applies the migrations to the remote database and deploys the `production` environment. The Worker runs two scheduled jobs: a daily clean-up pass, which wipes everything on the 1st of each month, shortly after 00:00 Madrid time, and a second job that runs at 10:00 Madrid time (renewal reminders and verifier sync) and sends the grouped notifications at 10:00, 14:00 and 19:00 Madrid time. Both are defined in `triggers.crons`; the second one lists the UTC hours for winter and summer time, and the code only acts at the right Madrid hour.

## 3. Secrets

```sh
./scripts/setup-secrets.sh
```

It creates `SESSION_ENCRYPTION_KEY`, `HMAC_SECRET`, `ATPROTO_CLIENT_PRIVATE_KEY` and `VAPID_PRIVATE_JWK` as Worker secrets, and writes the public push key to `.vapid-public.txt`. Put that value in `VAPID_PUBLIC` and deploy again. For the iPhone app's notifications, `scripts/setup-apns.sh` stores `APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID` and `APNS_TOPIC` as Worker secrets from the `.p8` key downloaded from the Apple developer portal (Keys, Apple Push Notifications service). Without them the iPhone app gets no notifications and the rest works as before. Never commit the secrets, and keep a safe copy of them: if you lose `HMAC_SECRET`, existing interests and blocks cannot be matched any more.

Whether the secrets can be created before the first deploy was not verified, which is why they come after it.

## 4. Check it

```sh
curl https://YOUR_HOST/api/health
curl https://YOUR_HOST/client-metadata.json
```

Then sign in with a test account. Real sign-in is the part that cannot be tested locally.

## 5. Make it yours

Replace the controller and contact details and review the legal texts in `packages/i18n/legal.ts` (they are drafts written for the author's own instance), the metadata in `apps/web/index.html`, the social image (`og-image.jpg`, which is not included) and the brand link in `apps/web/src/main.tsx`.

## Updating

```sh
git pull
npm ci
npm run deploy
```

## Notes for operators

- Data is wiped on the 1st of each month. Keep that promise: do not change the schedule without telling people.
- The `/api/dev/*` routes exist only when `DEV_MODE` is `1`. Keep it at `0` in production.
