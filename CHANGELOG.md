# Changelog

Mutual uses a simple `0.N` version number that increases with each deployment. The current number is shown, discreetly, at the bottom of the Settings screen and lives in `packages/core/version.ts`. Each release is tagged `v0.N`.

## 0.80 (2026-12-21)

El mazo deja de mostrar a quien el usuario ha bloqueado en Bluesky, a quien lo ha bloqueado a él y a quien está bloqueado por lista de moderación, también en «personas con las que no tengo relación» y en la segunda línea de contactos. La comprobación usa los campos de bloqueo de `getRelationships`, que antes se ignoraban, y también se aplica al marcar interés. Si Bluesky no responde, el mazo falla cerrado.

## 0.79 (2026-12-21)

Moderación y textos legales. Se puede denunciar y bloquear a cualquier persona desde una tarjeta, un chat o la lista de miembros de un club; la denuncia de un mensaje puede enviarse también a la moderación de Bluesky y el bloqueo publicarse en Bluesky, siempre por elección de la persona. Los nombres de club, mensajes fijados, propuestas y mensajes escritos en la aplicación se rechazan si contienen términos de la lista de palabras ofensivas. Al suspender un perfil o un club se guarda y muestra el motivo y la fecha, y se guarda durante 365 días una huella del DID para impedir un nuevo registro (migración 0026). Textos legales en versión 1.0 con Kripties Fundación como responsable; el registro pide por separado edad, lectura de la política de privacidad y aceptación de las condiciones, y las personas ya registradas deben aceptar de nuevo (`POST /api/consent`). En la app de iPhone el sonido queda activo desde el inicio sin esperar a un toque en la web integrada.

## 0.78 (2026-12-21)

Avisos para la app de iPhone. El servidor sabe ahora enviar avisos a la app nativa por el servicio de notificaciones de Apple (APNs), además del aviso web que ya tenía la PWA. La app registra el dispositivo al activar los avisos en Ajustes y al abrirse, y lo da de baja al cerrar sesión o al desactivar los avisos. Los textos van en los ocho idiomas, sin nombres ni datos de otras personas, y al tocar el aviso la app abre la pantalla que corresponde. El envío necesita cuatro secretos del Worker (`APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC`) y la clave de Apple; sin ellos el servidor sigue como antes y la web no ofrece el aviso nativo. Migración `0025_push_apns`: una tabla con el identificador del dispositivo (token), su entorno y el idioma. Se borra al cerrar sesión, al desactivar los avisos, al borrar el perfil o cuando este caduca, y aparece en la exportación de datos. Si Apple rechaza un token de pruebas o de producción, el servidor prueba el otro y recuerda el que funcionó. Pendiente antes de publicar la app: actualizar los textos legales para mencionar este identificador.

## 0.77 (2026-12-20)

El número de versión al final de Ajustes abre la página de diagnóstico, que ahora tiene un botón «Volver a Mutual». Sirve para leer las medidas desde la PWA instalada, donde no hay barra de direcciones.

## 0.76 (2026-12-20)

La página /diag.html muestra ahora también el tamaño de la ventana, el visualViewport, la zona segura (arriba, derecha, abajo, izquierda), el modo de pantalla y la densidad de píxeles, para comparar la app y la PWA instalada en un iPhone.

## 0.75 (2026-12-20)

Juegos a pantalla completa: se ocultan la barra de pestañas, la cabecera y la fila del mazo (JUEGOS ya no queda flotando). Parchís y Topo ajustan el tamaño del tablero al hueco disponible, de modo que sus botones inferiores se ven enteros sin desplazar.

## 0.74 (2026-12-20)

El botón JUEGOS pasa a la fila de «Mi entorno», el último por la derecha. «Mi entorno» ya no ocupa tanto: la franja de mutuals solo aparece si hay estados, y en pantallas estrechas los controles de la fila se compactan. Criterio general: si un texto no cabe, desaparece (el interruptor se queda sin etiqueta) en lugar de partirse en varias líneas.

## 0.73 (2026-12-20)

Sin hoja de juegos superpuesta: el botón JUEGOS retira el mazo y muestra los juegos en su sitio (otra pulsación devuelve el mazo) y, si no hay mazo, los juegos ocupan su lugar directamente. En iPhone la página no se desplaza; los juegos se desplazan dentro de su zona. El mensaje de estado compartido pierde el botón de cerrar, gana espacio y se desvanece solo al segundo.

## 0.72 (2026-12-20)

Los juegos a pantalla completa ocultan la barra de estado de la app de iPhone y la vuelven a mostrar al salir. En vertical, Tapiz a pantalla completa pone los botones bajo el tablero, que así crece y no deja un hueco vacío arriba.

## 0.71 (2026-12-20)

Corrige la 0.70: las tarjetas del Mazo perdían el color en el iPhone (la regla de cristal de la cabecera también afectaba a la tarjeta superior). Sin tarjetas, los juegos se abren solos; el aviso «Por hoy no hay más tarjetas» sale sin animación y solo cuando el mazo está realmente vacío: un fallo al cargar ya no se presenta como mazo vacío.

## 0.70 (2026-12-20)

Interfaz de iPhone (app y PWA instalada en iOS): cabecera y barra inferior de cristal más compactas, interruptores de estilo iOS, textos de apoyo más ligeros y hojas inferiores con asa. El Mazo no se desplaza: los juegos se abren en una hoja con el botón JUEGOS y, sin tarjetas, el mazo muestra un aviso con acceso a los juegos. Nueva pantalla de entrada: logo, lema y formulario; los pasos y la información previa pasan a una hoja «Antes de entrar». Se quita el botón «Elegir a quién conocer» del Mazo. En Safari normal la web no cambia.

## 0.69 (2026-12-20)

Bloqueo biométrico conectado al Face ID nativo de la app de iPhone: dentro de la app el bloqueo usa el puente nativo (Face ID o código del iPhone) en lugar de WebAuthn, que allí no funciona. En el navegador sigue igual. La web avisa a la app de si el bloqueo está activo, y al volver tras 30 s o más se pinta el bloqueo de inmediato, sin destello del contenido.

## 0.68 (2026-12-20)

En Partidas con mutuals, los tres botones (Con mutuals, Con máquinas, Atrás) van en una sola línea al principio de la página. Atrás vuelve a los juegos; Con máquinas y Atrás son de cristal. Traducido a los ocho idiomas.

## 0.67 (2026-12-20)

Botón JUEGOS de cristal al inicio de la barra de estados, fijo a la izquierda mientras los círculos de los mutuals se deslizan. Lleva a los juegos y los abre también cuando hay cartas en el mazo. La barra se muestra siempre, aunque ningún mutual tenga estado.

## 0.66 (2026-12-20)

Parchís y Topo caben enteros en el iPhone sin desplazar la página: el marcador de jugadores y los botones se solapan con los bordes del tablero, los cinco botones (con pantalla completa) van en una sola línea junto a los dados, y en Topo los iconos pasan arriba y la barra de preguntas queda libre de la barra inferior. Se elimina la franja de 16 px en pantalla completa. El gorro navideño del logo queda centrado entre los dos círculos.

## 0.65 (2026-12-20)

Novedad dentro de la app que resume lo nuevo de las versiones 0.62 a 0.64 (pantalla completa, mascota y modo automático en Parchís, mensaje fijado en clubes, enlaces activos, avisos de partidas), en los ocho idiomas.

## 0.64 (2026-12-20)

Moderación (guía 1.2 de Apple): los textos de los clubes (nombre, mensaje fijado, título de propuesta) pasan por un aviso automático a moderación cuando coinciden con una lista de términos ofensivos, sin retirar nada por sí solo, y los textos legales recogen la revisión de denuncias en 24 horas como máximo y la tolerancia cero con el contenido ofensivo. LEGAL_VERSION no cambia.

## 0.63 (2026-12-20)

Puente con la app de iOS: háptica en Parchís, Topo y 2048 (con `window.MutualNative` en la app y `navigator.vibrate` en la web, respetando el movimiento reducido), contador de avisos en el icono de la app y, dentro de la app, el ajuste de avisos explica que las notificaciones fuera de la app llegarán más adelante en lugar de ofrecer el Web Push, que no funciona allí.

## 0.62 (2026-12-20)

- Full-screen button in Parchís, Topo and 2048. Parchís: with doubles only one piece of a barrier may move; pieces keep their look while moving; softer camera; more board space; pick your mascot among all moods; monospace numbers on piece choices; online, a seat idle for 20 seconds plays on automatic until its owner turns the auto icon off. Cards: mood button at the top right, connection type next to the name, proposals on one line, scroll no longer over the rounded corners. Messages show active links (new window); group admins can pin a message (kept in Mutual); optional notice to the «Juega con mutuals» group or by Bluesky before a game; pending games listed under Games; accepting an invitation sends a push that opens the game.

## 0.61 (2026-12-19)

- Topo, a new deduction game for two with 24 original pixel-art creatures. Ask about colour, glasses, freckles, tongue, hat, antennae, scarf or bow tie; answers are automatic and rule out cards with a flip; tap a creature to guess. Equal turns: if the first player guesses right, the rival gets one last turn. Play against Pipo (easy), Mika (medium) or Lola (expert), or challenge a mutual by turns, with alerts and push notifications. The rival's creature never reaches your browser before the end. Turn messages appear as glass bubbles over the board, readable in dark mode and without pushing the question bar off screen: yours at the bottom in pink, your rival's at the top in blue, one at a time. Your moves and your rival's have different sounds.
- A Challenge button replaces the Parchís button on mutual cards, the profile sheet and private conversations, and lets you pick Parchís or Topo. The games page is now Games with mutuals and lists both.
- Five new statuses: zombie, soaked, toasted, falling asleep and «Let's dance!», each with art, sound and a shareable video. The status picker shows three columns with names, and the Pet switch and Clear status sit at the top. «Voy a tono» is now «Voy piripi» in Spanish.
- Shared status videos now show the pixel sky, mountains and brick ground of the Mutual promo video, with the outlined logo.
- Parchís and Topo open with the same magic reveal as Tapiz, and Topo also fixes the board in place while a game is on.
- Topo creatures redrawn at higher resolution, with four body shapes, varied eyes and smiles, waving arms, feet and a soft shadow. The traits you ask about look the same as before.
- Christmas look until 7 January (Madrid time): pixel snow falling, a red ribbon under the header, a Santa hat on the logo, snow on the tab bar and a short jingle-bells tune with sleigh bells on the first tap after opening the app, if sound is on. The snow hides during games and with reduced motion.
- The open club «Juega con mutuals», run by the service, is offered once to everyone after this update, to find people to play parchís and Topo with.
- «Games with mutuals» has a new «Play with your mutuals» button next to «Play against the machines»: pick the game, then a mutual from a drop-down for Topo or several mutuals for parchís.
- The summary icons at the top of the alerts sheet now count only unread alerts, and a «Mark as read» button sits next to the title.
- In online Topo and parchís a glass card in the middle of the board says «Waiting for your opponent's move», with a small hint that you can do other things and come back later.
- New folder `ios-app`: Capacitor iOS shell that loads mutual.allbut.art, with `PROBAR-SIMULADOR.sh` to build and run it in the iOS Simulator. Not in the store build yet.
- Parchís and Topo have a pause button with Resume and Quit game. Against the machines, quitting ends the game; with mutuals it asks first, because a machine takes your seat in parchís and your rival wins at Topo.
- Close buttons across the app are now an X-in-a-square icon, with the label kept for screen readers.
- Club group chats have a members button left of Close: it lists members with their handle and opens their profile inside the app.
- Home: the deck row now holds My circle, Deck (refresh) and Cards (restore discarded cards), each with an icon, in one line in every language; the near-only label is shorter. The game row (Tapiz, Parchís, Mutuals) is centred.
- Tapping a mutual in the status strip opens their card in Mutuals instead of the Bluesky profile.
- The profile sheet of a mutual shows their status as a sticker in the top-right corner; tapping it plays the mascot.
- The messages sync note reads Updating, with a refresh icon.
- Parchís: game buttons on the left and dice on the right; a dice-cup rattle and landing sound when rolling; the home square of the player whose turn it is blinks. Player chips fit one row on narrow phones.
- Every trace of mu.social and Eurosky is gone from the app and the legal texts: post, profile and feedback links open Bluesky.
- Legal texts: Juan A. Esteban Ruiz is the sole controller; new Games section; sharing covers Tapiz and parchís images; device data includes local games; you can also complain to your own data protection authority.
- Security: a late Parchís acceptance also checks that the two people are still mutuals.
- The refresh deck button becomes a compact Deck button with a refresh icon, and a Mutuals button leads to your Parchís games with mutuals; both sit on the same line as the Tapiz and Parchís tabs. Mutuals shows a badge when a game is waiting for your move. The tabs, the button and the whole game fit on an iPhone screen without scrolling.
- The board turns so your colour always sits at the bottom left, as on a table: red in games against the machines.
- Each player's name sits on a glass label over the mascot in the centre of their home square.
- The four game buttons share one row with the dice; when a piece has to be chosen, the piece buttons take their place on the same row. The "your turn to roll" text is gone (screen readers still hear it): the dice blink and wobble instead, and only blink with reduced motion.
- Pieces are drawn as chips with an edge, a side and a shadow, so they stand out on the board when still.
- Doubles force you to break any pair you are part of, whether both pieces are yours or one belongs to someone else.
- Every square of the Parchís board shows its number (1 to 68), in a small pixel font that leaves room for the exit stars and safe-square flowers.
- A mutual invited to Parchís who has not answered when the game starts (because the host started early or 24 hours went by) is no longer dropped: a machine plays their seat until they accept, and when they accept they take the seat back and play from that point. Starting early now asks for confirmation if someone has not answered yet.
- The clubs a mutual belongs to are grouped in a button on the same line as their hobbies, opening a sheet with the list, instead of a row of chips.
- Tapping a mutual's status on their card plays that mascot's sound and a short jump.
- Parchís button in the profile sheet of a mutual (for example from the status stories), on the same line as the Bluesky button and the same size.
- Parchís button in the header of a private conversation, next to Close, opening the same challenge picker with that person already chosen.
- Messages and clubs notice a dead connection. If your account moves to another provider or the connection expires, Mutual forgets it and shows the connect button again instead of staying silent.
- Parchís with your mutuals. Each card in Mutuals has a Parchís button, next to Invite to club, that opens a challenge picker: choose two to four players and up to three mutuals; the empty seats go to the machines. Invitees accept or decline from the bell or the new Parchís games page; the host can start early, and after 24 hours without an answer a machine takes the seat. Games are turn based with 24 hours per move: Mutual sends a notification only when it is your turn, and when time runs out a legal move is played for you. The server rolls the dice and checks every move with the same rules engine, plays the machines' turns at once and keeps a log that each phone replays with the same zoom and effects. Only the players can see a game; it is deleted three days after it ends, after 30 days without activity, or when a player blocks another or deletes their profile. You can leave a game and a machine takes your seat. The privacy policy explains this new processing.
- Parchís. The empty deck now offers two games in glass tabs, Tapestry and Parchís, and remembers your choice. Parchís is played with two dice on the Spanish 68-square board, with two to four players: each die moves a piece, a 5 or a total of 5 brings a piece out, doubles roll again and force you to open a barrier, three doubles send the last piece home, and any two pieces on a square make a barrier. You choose which die to use by tapping it, and a magnifier (Z key) zooms the board on your movable pieces and can be dragged: you play red against the machines Lola, Pipo and Mika (there are always at least as many women as men among them), each with its own strategy and the same rules and dice as you. The rules engine is pure, shared code with its own tests, and the dice come from the browser's cryptographic generator. The game saves itself on the device and can be paused (also with the P key).
- Pixel art in the style of the promotional video: each colour is a character from the video (heart, cat, sun and the ball with headphones), each home shows its character, and every move zooms the camera in to follow the enlarged piece with its own motion and effects: the heart beats and leaves hearts, the cat pounces with squash and stretch and stars, the sun spins and sheds sparks, and the ball dances and plays notes. Captures, pieces sent home, three doubles and reaching the goal have their own effects.
- Share the end of a Parchís game on Bluesky, as with statuses and the Tapestry: the end panel has a Share on Bluesky button that, after you confirm, posts directly to your account with an image of the final board (1080 × 1080, with alt text) and a link to Mutual. The text names the machines you played against but never other people.
- 16-bit style sound effects synthesised in the browser for the dice, each character's hops, landing, leaving home, captures, bonuses, doubles, penalties, the goal, winning and losing, with the Mutual theme looping in the background.
- Playable by touch (tap a highlighted piece or the numbered buttons) and keyboard (Space or Enter to roll, D to switch die, 1 to 4 to choose, Z for the magnifier, P to pause). With reduced motion the moves happen without zoom or animation. A Rules panel lists the rules and the Mutual house rules.

## 0.60 (2026-12-19)

- Tapestry. When the Mutuals deck runs out of profiles, the empty screen becomes a 2048-style number-tile game drawn as pixel art in the style of the promotional video: a sunset world (a night one in dark mode) shows through the empty cells, the tiles are the video's blocks and the cat mascot keeps the beat. It appears with a short magic reveal and starts from a glass panel with a short explanation and a Play button, so the saved game is never resumed by surprise. Merge equal tiles to reach 2048, then keep playing if you wish. It is played by swiping on touch screens and with the arrow keys (or WASD) on a keyboard, with undo for the last move, and the controls are icon-only buttons beside the board, including a pause button (also the P key) that blocks the game and fades the music out until you resume. The mascot sits next to the score and best score. The game and the best score are saved on the device. The game code is loaded only when needed.
- Magic sounds for sliding, merging (the pitch rises with the tile), winning, losing and beating your record, all synthesised in the browser.
- The Mutual theme, the music of the promotional video, plays as a seamless loop only once you press Play. It is synthesised with Web Audio (no audio files), starts after the first touch, pauses when the app goes to the background and fades out when you leave the game or turn the sound off.
- The empty deck shows a "Refresh deck" glass button above the game, away from the board, and the page stops scrolling while you play so swipes only move the tiles.
- Lighter and smoother: the six extra languages and the legal texts now load on demand, which cuts the main script by about a third (249 to 156 KB compressed); tiles move with GPU transforms; unread counts refresh as soon as you return to the app.
- Share your score on Bluesky from the game: a share button beside the board (your best score) and in the end panel (this game's score). After you confirm, Mutual posts it straight to your account with a link card, without opening a composer. It uses the Bluesky connection of Messages; if it is not connected, the panel offers to connect.
- Verification badges (Bluesky and the trusted verifiers such as Eurosky) are gone: no badge on cards or profiles, no daily copy of verification records, no verifier moderation for admins and no lookup on each deck or Mutuals load. A migration deletes the copied verification data. The privacy policy no longer mentions it.
- Fixed a font ligature that turned "fi" into a different glyph in pixel-font texts.

## 0.59 (2026-12-18)

- Open clubs. A club moderator can mark a club as open (checkbox inside the club). Open clubs are listed to every Mutual user at the bottom of the Clubs tab, each with "Join" and "Decline". Joining needs no approval. Declined clubs stop being listed to that person. Private clubs work as before. Removed members and people the moderator blocks cannot join.
- Invite a mutual from inside the app. Any club member can pick a mutual and send an invitation; the person gets an alert (and the usual discreet push) and accepts or declines it under Clubs. In a private club an accepted invitation still goes to the moderator for approval, unless the moderator sent it. Invitations expire after 30 days.
- The moderator's browser adds to the Bluesky group chat the members who are not in it yet (on opening Mutual, every ten minutes and when opening Clubs or a club). People who joined an open club get the chat invitation once the moderator opens Mutual.
- Alerts: club permission alerts (join requests, invitations and moderation offers) now form their own group, second in the list, right under reports.
- Inviting from a club now opens one panel with three options: invite one of your mutuals inside the app, post the invitation on your Bluesky account from the app (uses the messaging connection, no extra permission), or share with other apps (copy the link when the device cannot share).
- The group chat button shows the number of new messages and the envelope wiggles (not with reduced motion). Clubs you belong to show the same envelope and number in the list. It checks every 20 seconds while the app is visible.
- Moderation: a reported club now shows its name, hobby, format, members and moderator, and is marked if it no longer exists.
- The invite panel is now a single centred row of equal buttons (Bluesky butterfly, system share, Close), with the list of mutuals below. Club invitation links are now `/c/<code>` and carry a generic preview card ("CLUBS" and the Mutual logo); old `#/c/<code>` links keep working. The Bluesky post is written in the language of the app.
- The wordmark in the header uses the pixel typeface and colours of the promo film (Pixelify Sans, SIL OFL 1.1, bundled locally).
- The chat window is wider and uses the full screen height; its send button is now an icon instead of wrapped text.
- Open clubs: the Clubs tab shows only the 5 best matches, ordered by mutuals already inside, then physical proximity (same city, then region, for in-person clubs), then shared language with the moderator. A "See all" button opens a search by name, hobby or city with paged results. Clubs and Messages swap places in the bottom bar.
- Posting a club invitation on Bluesky now attaches a link card (title "CLUBS · Mutual", club name and the preview image). If the image cannot be loaded the card is still attached without it. "My clubs" are ordered by recent activity: last chat message, last proposal by another member, or when you joined.
- In "My clubs", tapping a club opens its group chat directly (content left-aligned, envelope with count and wiggle when there are new messages). An info icon to the left of the envelope opens the club page.
- Profiles open in an internal window from more places: member names in the club page (members, requests and invite lists) and the status circles under the deck. Sheets (profile, hobbies, chat, club invitation) are now drawn on top of everything, which fixes the glitch where the second Mutuals card showed through when opening the first card's photo.
- Mutual cards get an "Invite to club" button next to "Propose activity"; it lists your active clubs and sends the invitation. The header wordmark and handle fit narrow phones.
- Alerts: groups with nothing new sink below the ones with unread items, and read items go after unread ones inside each group.
- Messages: fixed a duplicated first conversation. A club chat with only two members was listed as a direct chat with the other member. Messages now shows direct chats only (club chats live in Clubs), merges repeated direct chats with the same person, and the alerts count follows the same rule.
- Clubs: opening a club you don't belong to no longer shows the previous club's page with an error; it says the club doesn't exist or you're not a member. Invite links to open clubs now say "Open" and let people join straight away instead of asking for approval.
- Creating a club checks the five-club limit before making the Bluesky group chat, and leaves the chat if the club can't be saved, so no orphan chats are left behind. The city field only shows for in-person clubs.
- Alerts: the panel is fully opaque, the summary chips are taller, club permission alerts stack like the others, and club alerts show the club's name.
- Opening a chat now clears its unread badge at once everywhere (Messages, Clubs, the chat button and the alerts bell) instead of waiting for the next check.
- Mutual cards show "Member of:" with the clubs the person belongs to: open clubs, and private ones only if you are also a member. Settings has a switch to hide your clubs from your card (on by default). The data export includes it. The legal text says so.
- The club list marks clubs with news: unread chat (envelope and number), join requests waiting for the moderator, and proposals by others since you last opened the club (a "News" tag).
- Club group chats no longer appear in Messages, nor in the Messages counter or the alerts bell; they live under Clubs, whose tab now shows how many club chats have new messages.
- If you are in a club but not yet in its Bluesky chat, the chat window shows "Waiting to be added to the chat" instead of a message box that would fail.
- A new club's chat opens with a welcome message carrying the club name (also after a moderation handover). The moderator's browser sends it to existing club chats that are still empty.
- New migration `0018_clubes_abiertos.sql`: `clubs.open`, `club_declined`, `club_invitations`. New migration `0019_ficha_clubes.sql`: `profiles.show_clubs`.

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
