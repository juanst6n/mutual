const SHELL = 'mutual-shell-v2'
const good = r => r && r.ok && !String(r.headers.get('content-type') || '').includes('text/html')
self.addEventListener('install', e => { self.skipWaiting() })
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (u.pathname.startsWith('/api/') || u.pathname === '/sw.js' || u.pathname === '/diag' || u.pathname === '/diag.html' || u.pathname === '/diag.js' || u.pathname === '/client-metadata.json' || u.pathname === '/jwks.json' || u.pathname === '/manifest.webmanifest') return
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { if (r.ok && u.pathname === '/') { const c = r.clone(); caches.open(SHELL).then(x => x.put('/', c)) } return r }).catch(() => caches.match('/')))
    return
  }
  e.respondWith(caches.match(e.request).then(hit => good(hit) ? hit : fetch(e.request).then(r => { if (good(r) && u.pathname.startsWith('/assets/')) { const c = r.clone(); caches.open(SHELL).then(x => x.put(e.request, c)) } return r })))
})
const TXT = {
  es: { tp: "Te toca en Topo o te han retado", pc: "Te toca en el parchís", vf: 'Hay verificadores nuevos por revisar', ro: 'Aún puedes permanecer un mes más', pk: 'Alguien te ha mandado un toque', rt: 'Confirma que sigues en Mutual', rb: 'Si no confirmas antes de que acabe el mes, el día 1 se borra tu perfil y todo lo asociado.', rl: 'Hoy es el último día. Si no confirmas, mañana se borra tu perfil y todo lo asociado.', rp: 'Nueva denuncia', pe: 'Tienes una acción pendiente' },
  en: { tp: "Your turn in Topo, or a new challenge", pc: "It's your turn in parchís", vf: 'New verifiers to review', ro: 'You can stay on Mutual one more month', pk: 'Someone sent you a nudge', rt: 'Confirm you are staying on Mutual', rb: 'If you do not confirm before the month ends, your profile and everything linked to it is deleted on the 1st.', rl: 'Today is the last day. If you do not confirm, your profile and everything linked to it is deleted tomorrow.', rp: 'New report', pe: 'You have a pending action' },
  ca: { tp: "Et toca a Topo o t'han reptat", pc: "Et toca al parchís", vf: 'Hi ha verificadors nous per revisar', ro: 'Encara pots quedar-te un mes més', pk: 'Algú t\'ha enviat un toc', rt: 'Confirma que continues a Mutual', rb: "Si no confirmes abans que acabi el mes, l'1 s'esborra el teu perfil i tot el que hi està associat.", rl: "Avui és l'últim dia. Si no confirmes, demà s'esborra el teu perfil i tot el que hi està associat.", rp: 'Nova denúncia', pe: 'Tens una acció pendent' },
  gl: { tp: "Tócache en Topo ou desafiáronte", pc: "Tócache no parchís", vf: 'Hai verificadores novos por revisar', ro: 'Aínda podes quedar un mes máis', pk: 'Alguén che mandou un toque', rt: 'Confirma que segues en Mutual', rb: 'Se non confirmas antes de que remate o mes, o día 1 bórrase o teu perfil e todo o asociado.', rl: 'Hoxe é o último día. Se non confirmas, mañá bórrase o teu perfil e todo o asociado.', rp: 'Nova denuncia', pe: 'Tes unha acción pendente' },
  eu: { tp: "Zure txanda Topon, edo erronka berria", pc: "Zure txanda da parchísean", vf: 'Egiaztatzaile berriak berrikusteko', ro: 'Hilabete bat gehiagoz geratu zaitezke', pk: 'Norbaitek ukitu bat bidali dizu', rt: 'Berretsi Mutualen jarraitzen duzula', rb: 'Hilabetea amaitu aurretik berresten ez baduzu, hilaren 1ean zure profila eta berarekin lotutako guztia ezabatuko dira.', rl: 'Gaur da azken eguna. Berresten ez baduzu, bihar zure profila eta berarekin lotutako guztia ezabatuko dira.', rp: 'Salaketa berria', pe: 'Egiteko bat duzu zain' },
  de: { tp: "Du bist dran bei Topo oder wurdest herausgefordert", pc: "Du bist dran beim Parchís", vf: 'Neue Verifizierer zur Prüfung', ro: 'Du kannst noch einen Monat bleiben', pk: 'Jemand hat dir einen Anstupser geschickt', rt: 'Bestätige, dass du bei Mutual bleibst', rb: 'Wenn du nicht vor Monatsende bestätigst, werden dein Profil und alles Zugehörige am 1. gelöscht.', rl: 'Heute ist der letzte Tag. Wenn du nicht bestätigst, werden dein Profil und alles Zugehörige morgen gelöscht.', rp: 'Neue Meldung', pe: 'Du hast eine offene Aktion' },
  fr: { tp: "À vous de jouer à Topo, ou nouveau défi", pc: "C'est ton tour au parchís", vf: 'De nouveaux vérificateurs à examiner', ro: 'Tu peux encore rester un mois de plus', pk: 'Quelqu’un t’a envoyé un coucou', rt: 'Confirmez que vous restez sur Mutual', rb: "Si vous ne confirmez pas avant la fin du mois, votre profil et tout ce qui y est associé seront effacés le 1er.", rl: "Aujourd'hui est le dernier jour. Si vous ne confirmez pas, votre profil et tout ce qui y est associé seront effacés demain.", rp: 'Nouveau signalement', pe: 'Vous avez une action en attente' },
  it: { tp: "Tocca a te a Topo, o nuova sfida", pc: "Tocca a te a parchís", vf: 'Nuovi verificatori da rivedere', ro: 'Puoi restare ancora un mese', pk: 'Qualcuno ti ha mandato un tocco', rt: 'Conferma che resti su Mutual', rb: 'Se non confermi prima della fine del mese, il giorno 1 verranno cancellati il tuo profilo e tutto ciò che è collegato.', rl: 'Oggi è l\'ultimo giorno. Se non confermi, domani verranno cancellati il tuo profilo e tutto ciò che è collegato.', rp: 'Nuova segnalazione', pe: 'Hai un\'azione in sospeso' }
}
const ACC = { es: 'Han aceptado tu partida', en: 'Someone accepted your game', ca: 'Han acceptat la teva partida', de: 'Deine Partie wurde angenommen', eu: 'Zure partida onartu dute', fr: 'Ta partie a été acceptée', gl: 'Aceptaron a túa partida', it: 'Hanno accettato la tua partita' }
self.addEventListener('push', e => {
  const code = String((self.navigator.language || 'es')).toLowerCase().split('-')[0]
  const x = TXT[code] || TXT.es
  e.waitUntil((async () => {
    let kind = ''
    let info = {}
    try {
      const ac = new AbortController()
      const timer = setTimeout(() => ac.abort(), 3500)
      const r = await fetch('/api/push/peek', { credentials: 'same-origin', signal: ac.signal })
      clearTimeout(timer)
      if (r.ok) { info = await r.json(); kind = String(info.kind || '') }
    } catch {}
    if (kind === 'acc' && typeof info.url === 'string' && info.url.startsWith('/#/')) await self.registration.showNotification(ACC[code] || ACC.es, { tag: 'acc', renotify: true, icon: '/icon-192.png', data: { url: info.url } })
    else if (kind === 'renew') {
      await self.registration.showNotification(info.last ? x.rt : x.ro, { body: info.last ? x.rl : x.rb, tag: 'renew', renotify: true, icon: '/icon-192.png', data: { url: '/#/settings' } })
    } else if (kind === 'report') await self.registration.showNotification(x.rp, { tag: 'report', renotify: true, icon: '/icon-192.png', data: { url: '/#/admin' } })
    else if (kind === 'verifier') await self.registration.showNotification(x.vf, { tag: 'verifier', renotify: true, icon: '/icon-192.png', data: { url: '/#/admin' } })
    else if (kind === 'pch') await self.registration.showNotification(x.pc, { tag: 'pch', renotify: true, icon: '/icon-192.png', data: { url: '/#/parchis' } })
    else if (kind === 'tp') await self.registration.showNotification(x.tp, { tag: 'tp', renotify: true, icon: '/icon-192.png', data: { url: '/#/parchis' } })
    else if (kind === 'poke') await self.registration.showNotification(x.pk, { tag: 'pending', renotify: true, icon: '/icon-192.png', data: { url: '/#/matches' } })
    else await self.registration.showNotification(x.pe, { tag: 'pending', renotify: true, icon: '/icon-192.png', data: { url: '/#/matches' } })
  })())
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const target = (e.notification.data && e.notification.data.url) || '/#/matches'
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) {
      if (new URL(c.url).origin === location.origin) {
        try { c.postMessage({ type: 'nav', url: target }) } catch {}
        try { await c.focus() } catch {}
        try { if ('navigate' in c) await c.navigate(target) } catch {}
        return
      }
    }
    await self.clients.openWindow(target)
  })())
})
