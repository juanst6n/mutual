# Changelog

Mutual uses a simple `0.N` version number that increases with each deployment. The current number is shown, discreetly, at the bottom of the Settings screen and lives in `packages/core/version.ts`. Each release is tagged `v0.N`.

## 0.59 (2026-12-18)

- Open clubs. A club moderator can mark a club as open (checkbox inside the club). Open clubs are listed to every Mutual user at the bottom of the Clubs tab, each with "Join" and "Decline". Joining needs no approval. Declined clubs stop being listed to that person. Private clubs work as before. Removed members and people the moderator blocks cannot join.
- Invite a mutual from inside the app. Any club member can pick a mutual and send an invitation; the person gets an alert (and the usual discreet push) and accepts or declines it under Clubs. In a private club an accepted invitation still goes to the moderator for approval, unless the moderator sent it. Invitations expire after 30 days.
- The moderator's browser adds to the Bluesky group chat the members who are not in it yet (on opening Mutual, every ten minutes and when opening Clubs or a club). People who joined an open club get the chat invitation once the moderator opens Mutual.
- Alerts: club permission alerts (join requests, invitations and moderation offers) now form their own group, second in the list, right under reports.
- New migration `0018_clubes_abiertos.sql`: `clubs.open`, `club_declined`, `club_invitations`.

## 0.58 (2026-12-18)

- Clubs. A new tab replaces Spaces. Any member can create a private club (name, hobby, in person or online, optional city, a mascot). The creator moderates it. A Bluesky group chat with no public link is created from the moderator's browser with their messaging connection (`chat.bsky.group.createGroup`).
- Joining only through a Mutual invitation link (`/#/c/<code>`, valid 14 days). The link page explains the steps and leads to sign-in. The moderator admits each request; admitting adds the person to the chat (`addMembers`). People the moderator blocks in Mutual cannot request; Bluesky blocks are enforced by the chat service. Removed members cannot rejoin.
- When the moderator opens a club, Mutual compares the chat members with the club members and offers to remove anyone who is not in the club.
- Proposals inside each club (up to 80 characters, optional date) with "count me in". Deleted on the 1st of each month.
- Succession: if the moderator leaves, deletes their profile or does not renew, the longest-standing member is offered the role for 48 hours (alert and push). Accepting creates a new group chat with the members. If nobody accepts, or the club has no members left, it closes.
- Moderators can close a club (the chat is locked). Members can report a club; admins can suspend it.
- Club group chats open inside Mutual, in the same chat window as direct messages, and also appear in Messages. The notice about turning on messages hides once you are in an active club.
- Alerts: a compact row of counters by type opens the list. Report alerts for admins are crimson and come first; once a report is resolved, both admins get a note, listed at the bottom.
- New migration `0017_clubes.sql`. Club texts in eight languages (ca, gl, eu, de, fr and it need review).
- Legal texts rewritten from scratch and kept only in Spanish and English; other languages show the English text. They now cover messages, status sharing, clubs, push, verification, usage limits and recipients, and drop outdated references (Colibri, "no messaging").
- The status is now actually deleted from the database after one day. The data export now includes crush, activities, alerts, clubs, club requests and proposals, and reports made.
- Consent version `2026-12-borrador-7`.

## 0.57 (2026-12-18)

- Second administrator (satanejo.satan.social) through a new `admins` table (migration 0016), added to the list from the environment; admin renewal applies to both. `wrangler.jsonc` is untouched.
- Every mention of Eurosky is gone from the interface, texts and documents. Eurosky remains only as data in the verification sources. The app handle is now `mutual.app.leafplaza.eu` and links to its Bluesky profile; the handle under the logo is smaller.
- Direct messages accept emoji reactions (add and remove, through `chat.bsky.convo.addReaction` and `removeReaction`).
- Language names on cards are lowercase in Spanish, Catalan, Galician, French, Italian and Basque.
- Mutual cards: the close and report buttons are gone. Swipe left to delete (with confirmation) or right to report. With a keyboard, Delete removes and R reports.
- Statuses last one day. Two new ones: "I'm shivering" (teeth chattering, also in the sound) and "I'm tipsy" (a drunk raccoon), each with its looping MP4 with audio.
- A strip of circles under the deck shows the mutuals who changed status, newest first, with the status mascot over the photo. Tapping one opens their card in Mutuals. The deck card is shorter so the buttons are visible without scrolling.
- Alerts moved to a round bell button in the top bar, with a red dot when something is new. They are grouped and coloured by relevance: news (latest only), new crush, new match, unread messages, unread nudges. Match, message and nudge groups can be stacked and unstacked.
- Status panel: shorter one-line text, no title. Sharing text now adds a line with "Share yours" and a link to Mutual.
- "Communities" removed from Settings. The old Alerts tab is now "Spaces", a placeholder with a big mascot and a "coming soon" banner.
- The mu buttons (open profile in mu.social, share status to mu) are removed; sharing a status offers Bluesky only.
- Sign-ups from day 25 on expire on the first of the month two months later (this rule already existed and is covered by tests).

## 0.56 (2026-12-17)

- Share your status. After choosing a status, a bubble asks "Do you want to share your status?" with a mu button, a Bluesky button (both the same size) and "Not this time". Pressing mu or Bluesky creates one public post in your own account straight from your browser, with the same optional connection as messages; if it is not connected yet, you are sent to your provider to authorise it and the share finishes when you come back. Nothing passes through Mutual's servers and nothing is stored about it.
- A button only appears when the final files for that status and destination are listed in the catalogue (`packages/core/moodshare.ts`). In this version every status lists its looping MP4 with its own 16-bit sound (`/moods/<id>-v1.mp4`, served by Mutual itself), so the bubble shows both buttons. Until a status lists a public web tile record, the mu button publishes the same video post, so both buttons create an identical post.
- Choosing a status now plays its own short 16-bit chiptune sound (the same one as its web tile), generated in the browser with the Web Audio API. It respects the existing sound setting and plays nothing when clearing a status.
- The post text is the status label in the language of the app, followed by the hashtag #mutual (a real tag, not plain text).
- The mu button posts a link card that carries the web tile reference (`tile` with the record's AT-URI and CID, plus an optional thumbnail). The Bluesky button posts the video: the browser asks your server for a short service token, uploads the MP4 to Bluesky's video service and embeds the processed result (an animated GIF sent as an image would show as a still frame).
- New texts in eight languages (ca, gl, eu, de, fr and it need review by native speakers). The privacy text now says that Mutual only writes to your account when you ask it to share your status. The activity register is updated. No migration.

## 0.55 (2026-12-17)

- Back to the classic logo and app icons (no mascots). The clover and cat artwork is removed.
- New logo mark and app icons (clover and cat). The "mu" button label leans slightly to the left.
- Two new statuses: "I feel awful" (a dog with a thermometer) and "In my own world" (an alien with headphones).
- Status menu: the pet toggle now reads "Show pet" and "Clear status" sits on the same line.

## 0.54 (2026-12-16)

- Optional direct messages inside Mutual. A mutual's card shows an envelope when both profiles accept messages (public chat setting plus follow relations; unknown means hidden). The envelope opens a conversation window to read and send messages. Each person connects it once, voluntarily ("Connect messages"), with a browser-side OAuth public client (`@atcute/oauth-browser-client`) that asks for `transition:generic` and `transition:chat.bsky`. The session stays in that browser; Mutual's server never receives, stores or relays messages. The permission is broad (it covers chat and account changes) and can be disconnected from the same window. The content security policy now allows `connect-src https:` because each person's PDS can be any host; scripts are still limited to Mutual itself. New file `/dm-client-metadata.json`. Not verified against a real Eurosky or Bluesky session at release time.
- Messages tab: lists the conversations already open with your mutuals as name-only rows, highlighted when there is a new message, with an unread counter on the tab. The envelope is always shown on Mutuals cards, dimmed until it is checked that messages can be sent, and a discreet note says "Syncing with mu and Bluesky" while the checks run. The message field is readable in dark mode.
- The follow tag ("Mutual follow", "You follow", "Follows you") now sits next to the name, the "mu" button lost its arrow, the Block button was removed from the Mutuals cards, and Delete and Report became two round icon buttons aligned to the right. No migration.

## 0.53 (2026-12-16)

- Two new statuses: "Send me money" (a coin; in Spanish "Hazme un bizum") and "I want cuddles" (a teddy bear), for twelve in total. All status drawings are now centred on their circle. No migration.

## 0.52 (2026-12-16)

- New status, chosen from an always-visible blinking icon next to the language button that opens a dropdown: each person can pick one of ten fixed moods ("I'm in my happy era", "I'm on fire", "I'm in ghost mode"...), drawn as original kawaii illustrations. It replaces the explanatory text on the cards of people you matched with, is visible only to them and expires after seven days. There is no free text, so nothing to moderate. Migration `0015` adds `mood` and `mood_at` to `profiles`.
- The chosen status can walk around the screen as a small pet, only on the owner's own device. It can be switched off in that same dropdown and stays still when the system asks for reduced motion.
- Glass-style bubble with a blur fallback for browsers without `backdrop-filter` and for reduced transparency.

## 0.51 (2026-12-16)

- New original sounds with a retro messenger feel, all synthesised in the browser: a shaking buzz for the nudge, a bright marimba-like arpeggio with a final chord for a mutual, and a short three-note marimba figure for notifications. Not taken from any third-party recording.
- Administrators: every Saturday at about 14:00 Madrid time Mutual reads the public list "Trusted verifiers on mu" (the one averr.ing and mu use) and proposes the verifiers it does not have yet. An alert and a push notice reach the administrators; each proposal is approved or rejected by hand in Admin and nothing is activated automatically. New migration `0014`, table `verifier_candidates` (public DIDs and handles of organisations, no user data).
- Verification badges: besides the verifiers managed in Admin, the badge now shows the check that Bluesky itself or its trusted verifiers (for example The New York Times) give to a profile, read from the public profile that the app already loads, with the text "on Bluesky". If someone has both, the mu verification prevails.

## 0.50 (2026-12-16)

- New Nudge: in Mutuals, the Nudge button sends a short signal to someone you already have a mutual with. Their card moves to the top (second if there is a mutual crush), vibrates with a short buzz sound when they open Mutuals, and they can nudge back. One per person per day. Stored as who, to whom and when (latest per pair), deleted after seven days or earlier on unmatch, block, account deletion or the monthly reset. Migration 0013.
- New sounds, all synthesised in the browser: mutual, alert bell, new cards in the deck and the buzz. They start after the first tap and can be turned off in Settings.
- Suggestions and bugs now go to @mutual.eurosky.social through mu or Bluesky instead of a pre-filled email. The contact email stays in the legal pages as the data controller contact.
- Privacy: new sections on the AT Protocol account (Mutual only reads the DID and writes nothing to your repository) and on nudges. Legal texts remain drafts that need professional review.
- "Your crush" is now "Crush". The language list is in alphabetical order of the names shown. Bluesky and mu buttons in the profile sheet have the same size.

- Follow-up (same version, no notification): mu, Bluesky (butterfly logo), crush (heart) and nudge (hand) share one row on Mutuals cards; sound unlock reworked for iOS Safari; optional biometric screen lock in Settings (Face ID, Touch ID or device passcode through WebAuthn, local to the device, nothing sent to the server). Nudges only move a card up for 24 hours and never above an order you set with "Sort" afterwards. iOS audio set to ambient and suspended when idle, so the notch no longer shows audio playing. The renewal push moves from day 25 to day 27 at 10:00 (title "You can stay on Mutual one more month"), is only sent to people who have not renewed, and opens Settings, where the renew button now carries the circular arrows icon. The last-day push also opens Settings. A received nudge shows the hand button in inverted colours (filled, white hand) so it is clear you can nudge back. A nudge can always be returned when the other person nudged after your last one (the daily limit applies only when nothing new has come in), so the pink hand stays active until you answer. Settings: biometric lock now sits in the Status block with Sounds and vibration right below it, and Bugs and suggestions moved to just before the data export; its buttons are an arrow with "mu" and an arrow with the butterfly; the added languages and countries no longer touch their drop-down. The diagnostic page `/diag` (link "Diag" at the bottom of Settings) always shows the state of the installed app: requests, service worker, caches and local keys. If the page stays blank or unstyled for 4 seconds, a diagnostic panel (`/diag.js`) lists the errors and the status of the script and stylesheet requests, with a button that clears only the service worker and caches (it keeps history and settings). The service worker no longer stores an HTML page served in place of a missing script or stylesheet (the fallback of the host answers 200 for unknown paths), which could leave the installed app blank or unstyled after consecutive deployments; its cache is renamed so poisoned copies are discarded. If the app fails to start it now shows the error and a repair button (removes the service worker and caches, switches off the local lock) instead of a blank screen. The heart pulses like the received-nudge hand when the crush is mutual. A received nudge no longer adds a text line to the card: the hand button turns pink with a white hand that pulses softly (static with reduced motion) and sends the nudge back on tap. Mutuals, Alerts and the unread counters refresh by themselves when you return to the app from the background, so a nudge that arrived by push shows up without a manual reload. A nudge now sends its own push text ("Someone sent you a nudge", in eight languages) instead of the generic one; the push still carries no data and names nobody.

## 0.45 (2026-12-15)

- The mu.social button on deck and Mutuals cards now reads "mu", so it no longer wraps onto a second line in languages with longer labels. Its accessible name still says "Open on mu.social".
- Alerts news is now translated into all eight languages (Catalan, Galician and Basque used to show Spanish; German, French and Italian showed English). A test fails if a news item lacks a translation.
- Audit of the interface strings: all 353 keys are present and complete in every language, with the same placeholders and sentence count as the Spanish source.
- Settings has a new "See the welcome tour again" button. It replays the four onboarding steps with the current choices; nothing changes unless you change it, and you can close it at any step.
- Catalan, Galician and Basque translations remain unreviewed by native speakers (unverified).

- No migrations.

## 0.44 (2026-12-15)

- Eight interface languages: German, Catalan, Spanish, Basque, French, Galician, English and Italian (alphabetical order by their Spanish name). The initial language is the first one in the browser's language list that Mutual supports, otherwise Spanish; the stored choice always wins.
- New language selector: a compact globe button with the language code that opens a list of language names written in each language. It replaces the ES/EN pill and frees header width on small screens.
- Hobby names, the "How it works", privacy and terms pages, and push notification texts are translated. The legal texts in languages other than Spanish are courtesy translations: the Spanish version prevails, and the text says so.
- The Catalan, Galician and Basque translations have not been reviewed by native speakers (unverified). Corrections are welcome as issues or pull requests.
- News in Alerts is shown in Spanish for Spanish, Catalan, Galician and Basque, and in English for the rest.
- Communities: the card states that the book and music clubs currently run in Spanish.
- No migrations.

## 0.43 (2026-12-15)

- Onboarding: four steps (wider search, languages and country, ATlas city, and a reminder that more options live in Settings). It only appears to profiles that have not yet answered the wider-search question.
- Monthly renewal: the window now opens on the 25th. A new "Are you staying on Mutual?" selector opens from the renewal push, from the Alerts entry, and automatically the first time the app is opened from the 25th onwards. The banner and the Settings button remain.
- Push: the renewal reminders (25th and last day) are now informative and open the selector directly. Match notifications keep the discreet text.
- ATlas is now linked to https://atls.city wherever it is mentioned, including the privacy policy.
- Privacy policy updated (renewal window and reminder). The time of the last renewal reminder sent is stored.
- Migration 0012: adds `push_renew_at` to `profiles`.

## 0.42 (2026-12-14)

- Communities: the button now opens Colibri's web invite page directly in the browser, skipping the intermediate page that tried to open the native app and failed for some people. No migrations.

## 0.41 (2026-12-14)

- Settings: the "Spaces for groups (coming soon)" placeholder becomes "Communities": a button to the Mutual book club and music club, hosted in Colibri (an external, open AT Protocol app), with a short notice before leaving Mutual.
- Privacy policy: new "Communities (optional)" section stating that Mutual sends no data to Colibri and does not know who joins.
- No data is stored by Mutual for this. No migrations.

## 0.40 (2026-12-14)

- Performance: the admin verifiers list counts records with a single grouped query instead of one scan per verifier, and the verification sync check reads the verifiers table once instead of twice.
- Performance: the reciprocal-pick lookups in the deck and in picks used a full scan of the swipes table; they now use the primary key. Same results, far fewer D1 rows read. No migrations.

## 0.39 (2026-12-14)

- The "Coincidencias" / "Connections" tab is now called "Mutuals" in both languages.
- Privacy policy states that the administrator's profile stays valid automatically while it exists.
- No migrations.

## 0.38 (2026-12-14)

- Privacy policy updated (draft, pending legal review): ATlas city, free text in reports, result alerts, ordering of the deck, retention. New consent text: sign-up accepts only the terms, and the privacy policy is shown as information.
- Deleting a profile now also unlinks the reporter identifier from reports the person made.
- Adding the "Naturismo" hobby asks for confirmation, because it is shown on the card and can reveal intimate aspects.
- Report form warns not to include health or intimate information.
- New drafts in docs/: data protection impact assessment and record of processing activities. They are working documents, not legal advice.
- Consent version 2026-12-borrador-6. No migrations.

## 0.37 (2026-12-14)

- Reports: the "Other" reason now takes a short free text (3 to 500 characters). The reporter gets an alert with the result (accepted or rejected) when an admin resolves it, as long as the report is closed in the same month. Admins can accept without suspending.
- Closeness by city (opt-in): in Settings, a person can use the city they declared on ATlas (atls.city). Only the voluntary placement is read, once, when activating and again when renewing. A same-city or same-region bonus applies only between people who turned it on. It never filters anyone out and the city is shown to nobody.
- Deck filter renamed "Solo mi entorno" / "My circle only". English tab "Matches" is now "Connections".
- Migration 0011 (reports detail and outcome; city, city name and region on profiles).
- The update script no longer reports a failure when the final health check cannot verify the certificate from the local machine.

## 0.36 (2026-12-13)

- Matches: you can sort the list. Tap "Sort" and drag the handle of each row, or use the arrows. The order is stored only on your device.
- Deck: the "Close circle only" filter loses its redundant hint, so it fits on one line.
- Wording of the monthly deletion note on the People screen clarified.
- Mobile layout checked at 390 and 320 px wide in portrait (no horizontal overflow, touch targets of at least 44 px).

## 0.35 (2026-12-13)

- Deck: a block button on each card lets you block someone before any match. They never show up for you again and you never show up for them. Reuses the existing block table, no new data.
- Authenticated read requests (GET) no longer write a rate-limit row in the database; writes keep the per-user limit. This cuts database writes by a large factor. A rate-limiting rule at the edge (Cloudflare) is recommended to cover reads.
- Settings: hobbies and how you meet are now a separate panel from languages and countries, each with its own Save button (hobbies change often, languages rarely).
- Smoke tests cover blocking by card.

## 0.34 (2026-12-13)

Security hardening after an internal audit.

- Likes sent from the People list are now checked against your Bluesky follows, so the endpoint can no longer be used to find out whether an arbitrary account uses Mutual or to appear in the deck of someone you have no connection with.
- Daily swipe cap is now enforced atomically (concurrent requests could exceed it).
- Request bodies are rejected by `Content-Length` before being read.
- Extra headers: `object-src 'none'`, `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`, HSTS with `includeSubDomains`.

## 0.33 (2026-12-13)

- Deck: "Close circle only" replaces "Mutuals only". It shows people you follow, people who follow you and their close connections, and leaves out people outside your Bluesky surroundings.
- Languages you want to communicate in (up to 6): shown on cards and matches, and people who share a language with you are ranked slightly higher.
- Country you present yourself from (optional, shown to nobody) and up to 5 countries you want to see first (optional, private). They only change the order of the deck, they never hide anyone. Stored in `profiles` (migration `0010_paises_idiomas.sql`) and deleted with the profile.
- Settings: the duplicated interface-language selector is gone (the ES/EN switch in the header remains), "Spaces for groups (coming soon)" placeholder and an open source licence line.

## 0.32 (2026-12-13)

- Alerts: news items are now sorted by date, newest first (timestamps of earlier entries were wrong), and the release note carries its own entry.

## 0.31 (2026-12-13)

- "Set as crush": from Matches you can pick one match as your crush (one at a time; to pick someone else, remove the current one first). It stays secret unless the other person picks you too; then both cards are pinned first with a bold pink border and both get an alert. Stored in `crush` (migration `0008_crush.sql`), deleted on unmatch, block, profile deletion and every 1st.
- New hobbies: chatting, fishing, naturism, mountains, van life.
- Matches card layout: the crush button sits next to the profile buttons, and the modes and "Suggest an activity" share one row.

## 0.29 (2026-12-13)

- Matches: you can suggest one or two activities to share with a match (optional). The other person sees them in their matches list and gets an alert. Stored in `match_acts` (migration `0007_actividades.sql`), deleted on unmatch, block, profile deletion and every 1st.

## 0.28 (2026-12-13)

- New Alerts tab (bell icon, unread badge): new matches, matches that left or did not renew, version news, the renewal notice and, for moderators, new reports. Server alerts live in the `alerts` table (migration `0006_alertas.sql`) and are deleted after 30 days; match alerts also every 1st.
- New loading animation (shuffling anonymous cards, static with reduced motion).
- Moderation page: reports first, trusted verifiers below. The reporter identifier is deleted every 1st.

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
