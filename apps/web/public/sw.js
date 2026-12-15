const SHELL = 'mutual-shell-v1'
self.addEventListener('install', e => { self.skipWaiting() })
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (u.pathname.startsWith('/api/') || u.pathname === '/sw.js' || u.pathname === '/client-metadata.json' || u.pathname === '/jwks.json' || u.pathname === '/manifest.webmanifest') return
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(SHELL).then(x => x.put('/', c)); return r }).catch(() => caches.match('/')))
    return
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok && u.pathname.startsWith('/assets/')) { const c = r.clone(); caches.open(SHELL).then(x => x.put(e.request, c)) } return r })))
})
self.addEventListener('push', e => {
  const es = (self.navigator.language || 'es').toLowerCase().startsWith('es')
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
    if (kind === 'renew') {
      const last = !!info.last
      await self.registration.showNotification(es ? 'Confirma que sigues en Mutual' : 'Confirm you are staying on Mutual', { body: es ? (last ? 'Hoy es el último día. Si no confirmas, mañana se borra tu perfil y todo lo asociado.' : 'Si no confirmas antes de que acabe el mes, el día 1 se borra tu perfil y todo lo asociado.') : (last ? 'Today is the last day. If you do not confirm, your profile and everything linked to it is deleted tomorrow.' : 'If you do not confirm before the month ends, your profile and everything linked to it is deleted on the 1st.'), tag: 'renew', renotify: true, icon: '/icon-192.png', data: { url: '/#/renew' } })
    } else if (kind === 'report') await self.registration.showNotification(es ? 'Nueva denuncia' : 'New report', { tag: 'report', renotify: true, icon: '/icon-192.png', data: { url: '/#/admin' } })
    else await self.registration.showNotification(es ? 'Tienes una acción pendiente' : 'You have a pending action', { tag: 'pending', renotify: true, icon: '/icon-192.png', data: { url: '/#/matches' } })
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
