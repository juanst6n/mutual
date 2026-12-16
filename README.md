# Mutual

**Meet people around you on AT Protocol, by what you like doing.** Mutual is a swipe-style progressive web app for Bluesky, Eurosky and other AT Protocol accounts. You see people connected to you through the social graph, you say which ones you would like to meet (in person, online, or both), and only when the interest is mutual does anything get revealed.

Live instance (beta): <https://mutual.allbut.art> · Interface and legal texts in **eight languages** (German, Catalan, Spanish, Basque, French, Galician, English, Italian; legal texts other than Spanish are courtesy translations) · [Leer en español](README.es.md)

> **Status: beta.** The legal texts shipped with the app are drafts pending legal review. See [docs/legal-notes.md](docs/legal-notes.md).

## Principles

- **Free software.** Licensed under the [GNU AGPL v3 or later](LICENSE). If you run a modified version as a service, your users get its source code.
- **Free of charge.** No ads, no subscriptions. It is designed to run on free tiers (Cloudflare Workers and D1).
- **No data is sold.** Nothing is shared with third parties apart from the infrastructure provider that hosts the service. No analytics, no trackers, no fingerprinting.
- **Everything is wiped on the 1st of each month** (right after 00:00 Madrid time), unless the person expressly confirms they want to keep going. Profiles that were not confirmed are deleted, and everybody's interests and matches are deleted too.
- **Data minimisation.** No OAuth tokens are stored (the session is revoked as soon as your DID is known). Interests and blocks are stored as keyed hashes (HMAC), which are pseudonymous, not anonymous, and the texts say so. Cards you discard stay on your own device.
- **No chat.** Mutual does not host conversations. After a match, you talk on Bluesky or wherever you prefer.

## Features

- Deck of cards built from your public follows, followers and people they follow. Cards show the person's public Bluesky name, photo and bio, how they would like to meet (in person, online) and their hobbies, with the ones you share highlighted.
- 42 hobbies from a closed list. No free text in the Mutual profile.
- "Only mutuals" filter, search people to mark them even if they do not follow you, and an optional wider visibility setting (asked for with an explicit choice, never pre-ticked) to also meet people with no relation to you.
- Mutual interest reveals the match. Optional push notification with no content for matches (the renewal reminder from the 25th is informative), either instant (default) or grouped three times a day. Administrators also get a push when a report arrives.
- Block, report, remove a match. Moderation panel for the administrators configured in `ADMIN_DIDS`.
- Messages (optional): an envelope on a mutual's card when both profiles accept direct messages opens a conversation window. It needs a voluntary browser-side OAuth connection; messages never pass through Mutual's server.
- Status: one of twelve fixed moods with original illustrations, shown only to mutuals and expiring after seven days. It is chosen from an icon in the header and can walk around the owner's screen as a pet (optional, local to the device).
- Verification badge, read from the public `app.bsky.graph.verification` records of a list of trusted verifiers that administrators can edit. A weekly check proposes new verifiers from the public list "Trusted verifiers on mu" for manual approval. The checks Bluesky shows on public profiles are also displayed; the mu verification prevails.
- Monthly renewal window with in-app reminders, JSON export of your data, and delete-everything button.
- Installable PWA, eight languages (de, ca, es, eu, fr, gl, en, it) with instant switching, browser language by default, light and dark themes. Built with accessibility in mind, but not formally audited.

## How it works

| Part | Where | What |
| --- | --- | --- |
| API | `apps/worker` | Cloudflare Worker with a D1 (SQLite) database: sessions, profiles, hashed interests, matches, reports, cron jobs |
| Client | `apps/web` | React 19 + Vite PWA with a service worker |
| Rules | `packages/core` | Pure functions: Madrid time, hobbies, deck ranking, verifier list |
| Texts | `packages/i18n` | Strings in eight languages and legal pages |
| Schema | `migrations` | D1 migrations |
| Tests | `tests` | Unit tests (vitest) and a smoke test against a local Worker |

The browser reads your public follows and followers directly from a Bluesky AppView and sends only identifiers to the server. The server does not store them: it crosses them with the profiles that exist and checks each relationship with the AppView before showing anything.

## Run it locally

You need Node.js 22.13 or later.

```sh
npm install
cp wrangler.example.jsonc wrangler.jsonc
```

Create the git-ignored `.dev.vars` file with development values:

```sh
printf 'DEV_MODE=1\nADMIN_DIDS=did:dev:admin\nHMAC_SECRET=%s\nSESSION_ENCRYPTION_KEY=%s\n' "$(node scripts/keys.mjs hex)" "$(node scripts/keys.mjs b64)" > .dev.vars
```

Then apply the migrations and start the dev server:

```sh
npm run db:local
npm run dev
```

The app is at <http://localhost:8787>. In development mode there is a test login that does not use AT Protocol. Run the tests with `npm run typecheck`, `npm test` and, with the dev server up, `./scripts/reset-local.sh && node tests/smoke.mjs`.

## Deploy your own instance

See [docs/DEPLOY.md](docs/DEPLOY.md). Before opening a public instance, replace the legal texts and the controller's details in `packages/i18n/legal.ts`, the contact address, the metadata in `apps/web/index.html`, the social image, and the brand link in `apps/web/src/main.tsx`. Please use a different name for your own public instance so people can tell instances apart.

## Contributing

Issues and pull requests are welcome, in English or Spanish. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Security reports: [SECURITY.md](SECURITY.md).

## How it was built

Mutual was developed through **vibe coding**: the author directed the product and an AI assistant (Claude, by Anthropic) wrote most of the code. It has tests and has been used by the author on real devices, but it has not had an independent security or privacy audit. Reviews are especially welcome. Treat it accordingly before trusting it with sensitive deployments.

## Independence

Mutual is an independent project. It is not affiliated with or endorsed by Bluesky, Eurosky, mu.social or any other AT Protocol service.

## License and credits

Copyright (C) 2026 Juan A. Esteban Ruiz and contributors. Licensed under the GNU Affero General Public License, version 3 or later (AGPL-3.0-or-later). See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The Bricolage Grotesque typeface is licensed under the SIL Open Font License 1.1.
