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
    try { styled = getComputedStyle(document.body).fontFamily.indexOf('Times') < 0 } catch (e) {}
    if (root && root.childElementCount > 0 && styled) return
    var urls = [].slice.call(document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=modulepreload]')).map(function (n) { return n.src || n.href }).filter(function (u) { return u.indexOf('/assets/') > 0 })
    var out = ['Mutual diag', navigator.userAgent, 'standalone=' + (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches), 'root children=' + (root ? root.childElementCount : 'none'), 'styled=' + styled, 'sw=' + (navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : 'none')]
    var done = function () {
      var box = document.createElement('main')
      box.style.cssText = 'font:13px/1.4 -apple-system,sans-serif;padding:16px;color:#111;background:#fff;word-break:break-word;white-space:pre-wrap'
      var h = document.createElement('div'); h.textContent = out.concat(log).join('\n'); box.appendChild(h)
      var b = document.createElement('button'); b.textContent = 'Reparar y recargar'; b.style.cssText = 'margin-top:14px;padding:14px 18px;font-size:16px'; b.onclick = repair; box.appendChild(b)
      document.body.appendChild(box)
    }
    var jobs = urls.map(function (u) {
      return fetch(u, { cache: 'no-store' }).then(function (r) { return r.text().then(function (t) { out.push('GET ' + u.replace(location.origin, '') + ' ' + r.status + ' ' + r.headers.get('content-type') + ' ' + t.length + ' ' + JSON.stringify(t.slice(0, 40))) }) }).catch(function (e) { out.push('GET ' + u + ' FAIL ' + e) })
    })
    var cs = []
    try { cs.push(caches.keys().then(function (ks) { out.push('caches=' + ks.join(',')) })) } catch (e) {}
    Promise.all(jobs.concat(cs)).then(done, done)
  }
  setTimeout(show, 4000)
})()
