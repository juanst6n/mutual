# Changelog

Mutual uses a simple `0.N` version number that increases with each deployment. The current number is shown, discreetly, at the bottom of the Settings screen and lives in `packages/core/version.ts`. Each release is tagged `v0.N`.

## 0.27 (2026-12-13)

- Deck and matches: a small label shows the follow relationship (follows you, mutual follow, you follow, no follow) without changing the card size. It is computed in the browser from the public follow lists; nothing new is stored.
- The "Follow us" line moved to the top of Settings.
- Moderation: each report now records who filed it (the reporter's identifier, visible only to the moderator, kept 90 days). Migration `0005_denunciante.sql`. Reports made before this version show no reporter. The privacy text is updated.
- Tapping the "New report" notification now opens the moderation page, also when the app is already open.
- Accounts listed in `ADMIN_DIDS` keep their profile active: the daily pass extends it instead of letting it expire.

## 0.26 (2026-12-13)

- Reports: administrators receive a push notification when a report is filed. The admin page lists open reports from newest to oldest, with a direct link to the reported profile on mu.social. The notification opens that page.
- Profile and match dialogs no longer overflow on narrow screens with long handles, and the scrollbar of dialogs no longer sticks out of the rounded corner on desktop Chrome.
- A "Follow us on Bluesky/Eurosky" line with a link to the project account sits next to the legal links (this was announced as 0.25 and shipped together with 0.26).

## 0.24 (2026-12-13)

- Match notifications no longer have a daily cap.
- New setting: notifications can be instant (default) or grouped three times a day (10:00, 14:00 and 19:00 Madrid time).
- Database migration `0004_avisos.sql` (two columns on `profiles`).
- The second scheduled job in `wrangler.jsonc` now runs at `0 8,9,12,13,17,18 * * *`. Self-hosters must update their cron triggers; see `wrangler.example.jsonc`.
- The privacy text mentions the new preference.

## 0.23 (2026-12-13)

- The "on mu.social" verification badge sits to the right of the name (icon only on deck cards and very narrow screens).

## 0.22 (2026-12-13)

- The terms page states that Mutual is free software under AGPL-3.0-or-later, with a link to the source code.
- The app version is shown at the bottom of the Settings screen.

## 0.21 and earlier

First public release of the source code. See the commit history.
