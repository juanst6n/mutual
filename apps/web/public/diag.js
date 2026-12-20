(function () {
  var log = []
  var add = function (s) { if (log.length < 20) log.push(String(s).slice(0, 300)) }
  addEventListener('error', function (e) {
    var t = e.target
    if (t && t !== window && (t.src || t.href)) add('LOAD FAIL ' + (t.src || t.href))
    else add('ERROR ' + (e.message || '') + ' @' + (e.filename || '') + ':' + (e.lineno || '') + ':' + (e.colno || ''))
  }, true)
  addEventListener('unhandledrejection', function (e) { add('REJECT ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)) })
  document.addEventListener('securitypolicyviolation', function (e) { add('CSP ' + e.violatedDirective + ' ' + e.blockedURI) })
  var repair = function () {
    var p = []
    try { p.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister() })) })) } catch (e) {}
    try { p.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k) })) })) } catch (e) {}
    Promise.all(p).catch(function () {}).then(function () { location.replace('/') })
  }
  var show = function () {
    var root = document.getElementById('root')
    var styled = false
    try { styled = [].slice.call(document.styleSheets).some(function (x) { try { return x.cssRules.length > 0 } catch (e) { return true } }) } catch (e) {}
    var force = /^\/diag\/?$/.test(location.pathname)
    if (!force && root && root.childElementCount > 0 && styled) return
    var urls = [].slice.call(document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=modulepreload]')).map(function (n) { return n.src || n.href }).filter(function (u) { return u.indexOf('/assets/') > 0 })
    var out = ['Mutual diag', navigator.userAgent, 'standalone=' + (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches), 'root children=' + (root ? root.childElementCount : 'none'), 'stylesheets applied=' + styled, 'font=' + (function () { try { return getComputedStyle(document.body).fontFamily } catch (e) { return '?' } })(), 'sw=' + (navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : 'none'),
      'display-mode=' + ['fullscreen','standalone','minimal-ui','browser'].filter(function (m) { return matchMedia('(display-mode: ' + m + ')').matches }).join(','), 'viewport=' + innerWidth + 'x' + innerHeight, 'visualViewport.height=' + (window.visualViewport ? window.visualViewport.height : 'n/a'), 'screen=' + screen.width + 'x' + screen.height, 'dpr=' + devicePixelRatio, (function () { try { var p = document.createElement('div'); p.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(p); var c = getComputedStyle(p); var r = 'safe-area top/right/bottom/left=' + c.paddingTop + '/' + c.paddingRight + '/' + c.paddingBottom + '/' + c.paddingLeft; p.remove(); return r } catch (e) { return 'safe-area FAIL ' + e } })()]
    var done = function () {
      var box = document.createElement('main')
      box.style.cssText = 'font:13px/1.4 -apple-system,sans-serif;padding:16px;color:#111;background:#fff;word-break:break-word;white-space:pre-wrap'
      var h = document.createElement('div'); h.textContent = out.concat(log).join('\n'); box.appendChild(h)
      var v = document.createElement('button'); v.textContent = 'Volver a Mutual'; v.style.cssText = 'margin:14px 10px 0 0;padding:14px 18px;font-size:16px'; v.onclick = function () { location.replace('/') }; box.appendChild(v)
      var b = document.createElement('button'); b.textContent = 'Reparar y recargar'; b.style.cssText = 'margin-top:14px;padding:14px 18px;font-size:16px'; b.onclick = repair; box.appendChild(b)
      document.body.appendChild(box)
    }
    var jobs = urls.map(function (u) {
      return fetch(u, { cache: 'no-store' }).then(function (r) { return r.text().then(function (t) { out.push('GET ' + u.replace(location.origin, '') + ' ' + r.status + ' ' + r.headers.get('content-type') + ' ' + t.length + ' ' + JSON.stringify(t.slice(0, 40))) }) }).catch(function (e) { out.push('GET ' + u + ' FAIL ' + e) })
    })
    var cs = []
    if (force) cs.push(fetch('/', { cache: 'no-store' }).then(function (r) { return r.text() }).then(function (t) { var m = t.match(/\/assets\/[^"]+/g) || []; out.push('index lists ' + m.join(' ')); return Promise.all(m.map(function (u) { return fetch(u).then(function (r) { return r.text().then(function (x) { out.push('GET ' + u + ' ' + r.status + ' ' + r.headers.get('content-type') + ' ' + x.length + ' ' + JSON.stringify(x.slice(0, 40))) }) }).catch(function (e) { out.push('GET ' + u + ' FAIL ' + e) }) })) }).catch(function (e) { out.push('index FAIL ' + e) }))
    try { out.push('localStorage=' + Object.keys(localStorage).map(function (k) { return k + ':' + String(localStorage.getItem(k)).length }).join(' ')) } catch (e) { out.push('localStorage FAIL ' + e) }
    ;['/api/health', '/api/me'].forEach(function (u) { cs.push(fetch(u).then(function (r) { out.push(u + ' ' + r.status) }).catch(function (e) { out.push(u + ' FAIL ' + e) })) })
    try { cs.push(caches.keys().then(function (ks) { out.push('caches=' + ks.join(',')) })) } catch (e) {}
    Promise.all(jobs.concat(cs)).then(done, done)
  }
  setTimeout(show, /^\/diag\/?$/.test(location.pathname) ? 300 : 4000)
})()
