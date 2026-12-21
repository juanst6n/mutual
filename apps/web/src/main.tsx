import { Component, lazy, StrictMode, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Xmas, isXmas } from './xmas.tsx'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { iosShell } from './native.ts'
import { api, ApiError, appviewRef, C, Icon, Logo, madridYm, pickedKey, storage, translator, useApp, useLocale, clubConvos, dropNativePush, registerNativePush } from './app.tsx'
import { canNativePush } from './native.ts'
import { MoodArt, MoodPlaceholder, Pet, petEnabled, setPetEnabled } from './moods.tsx'
import { MOOD_IDS, isMood, type MoodId } from '../../../packages/core/moods.ts'
import { shareOptions } from '../../../packages/core/moodshare.ts'
import { ShareDialog, setPending, takePending, type SharePhase } from './moodshare.tsx'
import type { Dest } from './share.ts'
import { Clubs, ClubInvite, syncClubChats } from './clubs.tsx'
import { ConsentSheet, FeaturedClubSheet, Onboarding, RenewSheet, Admin, AlertsPanel, Shuffle, People, Deck, Landing, LegalPage, MatchOverlay, Matches, Messages, Settings, Signup } from './views.tsx'
const ParchisPage = lazy(() => import('./pchonline.tsx'))
const TopoGame = lazy(() => import('./tponline.tsx').then(x => ({ default: x.TopoGame })))
import { LOCALES, LOCALE_NAMES, type Key } from '../../../packages/i18n/index.ts'
import { newsUnread } from '../../../packages/core/news.ts'
import type { Page } from '../../../packages/i18n/legal.ts'
import { initSound, playMood, playSound } from './sound.ts'
import { setBadge } from './native.ts'
import { lockDisable, lockEnabled, lockRelockMs, lockVerify, syncNativeLock } from './lock.ts'
import './style.css'

function Banner() {
  const { t, me, reload } = useApp()
  const w = me.window
  if (!w.open || w.renewed) return null
  return (
    <aside className="banner" role="region" aria-label={t('renew')}>
      <p><strong>{t(w.daysLeft === 1 ? 'windowDay' : 'windowDays', { n: w.daysLeft })}</strong> {t('windowText')}</p>
      <button onClick={async () => { await api('renew', 'POST'); await reload() }}>{t('renew')}</button>
    </aside>
  )
}

function LockScreen({ onOpen }: { onOpen: () => void }) {
  const { t, reload } = useApp()
  const [fail, setFail] = useState(false)
  const [busy, setBusy] = useState(false)
  const go = async (quiet?: boolean) => {
    if (busy) return
    setBusy(true); setFail(false)
    const ok = await lockVerify(t('lockScreenTitle'))
    setBusy(false)
    if (ok) onOpen(); else if (!quiet) setFail(true)
  }
  useEffect(() => { void go(true) }, [])
  return (
    <main className="lockscreen">
      <Logo size={72} />
      <h1>{t('lockScreenTitle')}</h1>
      <button type="button" className="primary" disabled={busy} onClick={() => go()}>{t('lockUnlock')}</button>
      {fail && <p className="error" role="alert">{t('lockFail')}</p>}
      <button type="button" className="ghost" onClick={async () => { lockDisable(); await dropNativePush(); try { await api('auth/logout', 'POST') } catch {} location.hash = ''; onOpen(); await reload() }}>{t('lockEscape')}</button>
    </main>
  )
}

function Shell() {
  const [locale, setLocale] = useLocale()
  const t = translator(locale)
  const [hash, setHash] = useState(location.hash)
  const [me, setMe] = useState<any>(undefined)
  const [config, setConfig] = useState<{ contact: string; vapid: string; apns?: boolean; dev: boolean; maxSwipes: number; consentVersion?: string }>({ contact: '', vapid: '', dev: false, maxSwipes: 50 })
  const [error, setError] = useState(() => new URLSearchParams(location.search).get('error') ?? '')
  const [match, setMatch] = useState<string | null>(null)
  const [bump, setBump] = useState(0)
  useEffect(() => {
    let last = 0
    const f = () => { if (document.visibilityState !== 'visible' || Date.now() - last < 3000) return; last = Date.now(); setBump(b => b + 1) }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  const [dot, setDot] = useState(false)
  const [unread, setUnread] = useState(0)
  const pushSynced = useRef('')
  useEffect(() => {
    if (pushSynced.current === locale || !me?.profile?.push || !config.apns || !canNativePush()) return
    pushSynced.current = locale
    registerNativePush().catch(() => {})
  }, [me?.profile?.push, config.apns, locale])
  const [dmUnread, setDmUnread] = useState(0)
  const [clubUnread, setClubUnread] = useState(0)
  useEffect(() => {
    let alive = true
    const pull = async () => {
      try {
        if (localStorage.getItem('dmdid') !== me?.did || document.hidden) return
        const dm = await import('./dm.ts')
        const ms = await api<any[]>('matches')
        const l = await dm.convos(me!.did, new Set(ms.map(m => String(m.did))), await clubConvos())
        if (alive) { setDmUnread(l.filter(c => !c.group && c.unread > 0).length); setClubUnread(l.filter(c => c.group && c.unread > 0).length) }
      } catch {}
    }
    void pull()
    const iv = setInterval(pull, 60000)
    let rt: ReturnType<typeof setTimeout> | undefined
    const onRead = () => { clearTimeout(rt); rt = setTimeout(() => void pull(), 1200) }
    addEventListener('mutual-dm-read', onRead)
    const onVis = () => { if (!document.hidden) void pull() }
    document.addEventListener('visibilitychange', onVis)
    const sync = () => { if (me && !document.hidden && localStorage.getItem('dmdid') === me.did) void syncClubChats(me.did, name => translator(locale)('clubHello', { name })) }
    const t0 = setTimeout(sync, 4000)
    const iv2 = setInterval(sync, 600000)
    return () => { alive = false; clearInterval(iv); clearInterval(iv2); clearTimeout(t0); clearTimeout(rt); removeEventListener('mutual-dm-read', onRead); document.removeEventListener('visibilitychange', onVis) }
  }, [me?.did])
  const prevUnread = useRef<number | null>(null)
  useEffect(() => { initSound() }, [])
  const [locked, setLocked] = useState(lockEnabled())
  const hiddenAt = useRef(0)
  useEffect(() => { syncNativeLock() }, [])
  useEffect(() => {
    const f = () => {
      if (document.visibilityState === 'hidden') { hiddenAt.current = Date.now(); return }
      if (lockEnabled() && hiddenAt.current && Date.now() - hiddenAt.current >= lockRelockMs) flushSync(() => setLocked(true))
      hiddenAt.current = 0
    }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  const [deckKey, setDeckKey] = useState(0)
  const [renew, setRenew] = useState(false)
  const [replay, setReplay] = useState(false)
  const reload = async () => { setMe(await api('me').catch(() => null)) }
  const say = (e: unknown) => { const code = e instanceof ApiError ? e.code : 'server'; setError(code === 'offline' ? 'server' : code); if (code === 'unauthorized') setMe(null) }
  useEffect(() => {
    const f = () => { setHash(location.hash); setError(''); scrollTo(0, 0) }
    addEventListener('hashchange', f)
    api('config').then(c => { if (c.appview) appviewRef.url = c.appview; setConfig(c) }).catch(say)
    reload()
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => {
    if (!me?.profile) { setUnread(0); setBadge(0); return }
    api<{ unread: number }>('alerts/count').then(r => { const n = r.unread + newsUnread(Number(storage.get('newsSeen')) || null) + (me.window.open && !me.window.renewed && storage.get('renewSeen') !== madridYm() ? 1 : 0); if (prevUnread.current !== null && n > prevUnread.current) playSound('bell'); prevUnread.current = n; setBadge(n); setUnread(n) }).catch(() => {})
  }, [me?.did, !!me?.profile, hash, bump, me?.window?.open, me?.window?.renewed])
  useEffect(() => {
    if (!me?.profile) { setDot(false); return }
    api<any[]>('matches').then(l => { const seen = +(storage.get('matchesSeen') ?? 0); setDot(location.hash.startsWith('#/matches') ? false : l.some(m => m.at > seen)) }).catch(() => {})
  }, [me?.did, !!me?.profile, hash, bump])
  useEffect(() => {
    if (!me?.profile) return
    const day = new Date().toISOString().slice(0, 10)
    const k = 'resent-' + day
    if (storage.get(k)) return
    let dids: string[] = []
    try { dids = JSON.parse(storage.get(pickedKey(madridYm())) ?? '[]') } catch { /* sin efecto */ }
    storage.set(k, '1')
    if (!dids.length) return
    ;(async () => {
      for (let i = 0; i < dids.length; i += 100) {
        try { const r = await api<any>('like', 'POST', { dids: dids.slice(i, i + 100) }); if (r.matches?.length) { setBump(b => b + 1); setMatch(r.matches[0]) } } catch { return }
      }
    })()
  }, [me?.did, !!me?.profile])
  useEffect(() => {
    const pr = me?.profile
    if (!pr || !pr.wideAsked || pr.suspended) return
    const open = me.window.open && !me.window.renewed
    if (hash === '#/welcome') { history.replaceState(null, '', location.pathname + location.search + '#/settings'); setHash('#/settings'); setReplay(true); return }
    if (hash === '#/renew') { history.replaceState(null, '', location.pathname + location.search + '#/'); setHash('#/'); if (open) setRenew(true); return }
    if (open && storage.get('renewPrompt') !== madridYm()) { storage.set('renewPrompt', madridYm()); setRenew(true) }
  }, [me?.did, !!me?.profile, !!me?.profile?.wideAsked, hash, me?.window?.open, me?.window?.renewed])
  useEffect(() => { if (hash === '#/alerts') { history.replaceState(null, '', location.pathname + location.search + '#/'); setHash('#/'); setTimeout(() => dispatchEvent(new Event('openalerts')), 50) } }, [hash])
  useEffect(() => { const c = storage.get('clubInvite'); if (c && me?.profile && !hash.startsWith('#/c/')) { location.hash = '#/c/' + c } }, [me?.did, !!me?.profile])
  useEffect(() => { if (hash === '#/spaces') location.hash = '#/clubs' }, [hash])
  useEffect(() => { const p = new URLSearchParams(location.search); if (p.get('error')) history.replaceState(null, '', '/' + location.hash) }, [])
  const route = hash.replace(/^#\//, '')
  const legalPage = route.startsWith('legal/') ? (route.slice(6) as Page) : null
  let content: ReactNode
  let nav = false
  if (legalPage && ['how', 'privacy', 'conditions'].includes(legalPage)) content = <LegalPage page={legalPage} />
  else if (route.startsWith('c/') && me !== undefined) { content = <ClubInvite code={route.slice(2)} />; nav = !!me?.profile }
  else if (me === undefined) content = <main><div className="empty"><Shuffle /></div></main>
  else if (!me) content = <Landing />
  else if (!me.profile) content = <Signup />
  else {
    nav = true
    if (route === 'matches') content = <Matches reloadKey={bump} />
    else if (route === 'messages') content = <Messages />
    else if (route === 'clubs' || route.startsWith('clubs/')) content = <Clubs sub={route.slice(6)} />
    else if (route === 'settings') content = <Settings />
    else if (route === 'people') content = <People onMatch={setMatch} />
    else if (route === 'admin' && me.admin) content = <Admin />
    else if (route.startsWith('topo/')) content = <Suspense fallback={<main><div className="empty"><Shuffle /></div></main>}><TopoGame id={route.slice(5)} /></Suspense>
    else if (route === 'parchis' || route.startsWith('parchis/')) content = <Suspense fallback={<main><div className="empty"><Shuffle /></div></main>}><ParchisPage id={route.slice(8)} /></Suspense>
    else content = <main className="deckpage"><Banner /><Deck key={deckKey} onMatch={setMatch} /></main>
  }
  const showLock = locked && !!me?.profile
  if (showLock) { content = <LockScreen onOpen={() => { hiddenAt.current = 0; setLocked(false) }} />; nav = false }
  const tab = route === 'matches' || route === 'messages' || route === 'settings' ? route : route === 'clubs' || route.startsWith('clubs/') ? 'clubs' : 'deck'
  const tabs = [['deck', 'tabDeck', 'deck'], ['matches', 'tabMatches', 'matches'], ['clubs', 'tabClubs', 'clubs'], ['messages', 'dmTitle', 'mail'], ['settings', 'tabSettings', 'settings']] as const
  return (
    <C.Provider value={{ t, locale, setLocale, me, reload, config, say }}>
      <header className="top">
        <div className="brand">
          <a className="brandsym" href="#/" aria-label={t('brand')}><Logo size={44} /></a>
          <div className="brandtxt">
            <a className="brandname" href="#/">{t('brand')}</a>
            <a className="brandhandle" href="https://bsky.app/profile/mutual.app.leafplaza.eu" target="_blank" rel="noopener noreferrer">@mutual.app.leafplaza.eu</a>
          </div>
        </div>
        <div className="topright">{me?.profile && !me.profile.suspended && <MoodMenu />}{me?.profile && !me.profile.suspended && <AlertsMenu unread={unread + dmUnread} onRead={() => { prevUnread.current = 0; setUnread(0); setDmUnread(0) }} />}<LangMenu /></div>
      </header>
      {isXmas() && <Xmas />}
      {error && <p className="error notice" role="alert">{t(('err_' + error) as Key)}</p>}
      {content}
      {nav && isMood(me.profile?.mood) && <Pet mood={me.profile.mood} />}
      {nav && <nav className="tabs" aria-label={t('brand')}>{tabs.map(([r, k, icon]) => <a key={r} href={`#/${r === 'deck' ? '' : r}`} aria-current={tab === r ? 'page' : undefined}><span className="ico"><Icon name={icon} />{r === 'matches' && dot && <i className="dot" role="img" aria-label={t('newMatch')} />}{r === 'messages' && dmUnread > 0 && <i className="cnt" role="img" aria-label={t('dmNew')}>{dmUnread > 9 ? '9+' : dmUnread}</i>}{r === 'clubs' && clubUnread > 0 && <i className="cnt" role="img" aria-label={t('clubChatNew', { n: clubUnread })}>{clubUnread > 9 ? '9+' : clubUnread}</i>}</span>{t(k)}</a>)}</nav>}
      {nav && !legalPage && me.profile && !me.profile.suspended && config.consentVersion && me.profile.consentVersion !== config.consentVersion && <ConsentSheet />}
      {nav && me.profile && !me.profile.wideAsked && !me.profile.suspended && !match && <Onboarding onDone={on => { if (on) setDeckKey(k => k + 1) }} />}
      {replay && nav && me.profile?.wideAsked && !match && <Onboarding replay onClose={() => setReplay(false)} onDone={on => { if (on !== !!me.profile?.wide) setDeckKey(k => k + 1) }} />}
      {nav && me.profile?.wideAsked && !me.profile.suspended && !match && !renew && !replay && <FeaturedClubSheet />}
      {renew && nav && me.profile?.wideAsked && !match && <RenewSheet onClose={() => setRenew(false)} />}
      {match && <MatchOverlay did={match} onClose={() => { setMatch(null); setBump(b => b + 1) }} />}
    </C.Provider>
  )
}

try { if (iosShell()) document.documentElement.classList.add('ios') } catch {}
const es = (navigator.language || '').toLowerCase().startsWith('es')
async function repair() {
  try { const rs = await navigator.serviceWorker?.getRegistrations(); await Promise.all((rs ?? []).map(r => r.unregister())) } catch {}
  try { const ks = await caches?.keys(); await Promise.all((ks ?? []).map(k => caches.delete(k))) } catch {}
  try { lockDisable() } catch {}
  location.replace('/')
}

class Guard extends Component<{ children: ReactNode }, { err: string }> {
  state = { err: '' }
  static getDerivedStateFromError(e: unknown) { return { err: String((e as Error)?.stack || (e as Error)?.message || e).slice(0, 600) } }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <main className="lockscreen" role="alert">
        <h1>{es ? 'Mutual no ha podido arrancar' : 'Mutual could not start'}</h1>
        <pre style={{ maxWidth: '100%', whiteSpace: 'pre-wrap', wordBreak: 'break-word', textAlign: 'left', fontSize: '.72rem' }}>{this.state.err}</pre>
        <button type="button" className="primary" onClick={() => { void repair() }}>{es ? 'Reparar y recargar' : 'Repair and reload'}</button>
      </main>
    )
  }
}

const invitePath = /^\/c\/([\w-]{4,40})$/.exec(location.pathname)
if (invitePath) history.replaceState(null, '', '/#/c/' + invitePath[1])
const boot = () => createRoot(document.getElementById('root')!).render(<StrictMode><Guard><Shell /></Guard></StrictMode>)
if (location.pathname === '/dm/callback') import('./dm.ts').then(m => m.finishConnect()).catch(() => { history.replaceState(null, '', '/') }).then(boot)
else boot()
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
  navigator.serviceWorker.addEventListener('message', e => { const d = e.data; if (d && d.type === 'nav' && typeof d.url === 'string' && d.url.startsWith('/#/')) location.hash = d.url.slice(1) })
}

const loadedBundle = () => document.querySelector<HTMLScriptElement>('script[src*="/assets/index-"]')?.getAttribute('src') ?? ''
async function checkForUpdate() {
  try {
    const mine = loadedBundle()
    if (!mine || document.querySelector('[role="dialog"]')) return
    const html = await (await fetch('/', { cache: 'no-store' })).text()
    const latest = /\/assets\/index-[\w-]+\.js/.exec(html)?.[0]
    if (latest && !mine.endsWith(latest) && !document.querySelector('[role="dialog"]')) location.reload()
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate() })

function LangMenu() {
  const { t, locale, setLocale } = useApp()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div className="langmenu" ref={box}>
      <button type="button" className="langbtn" aria-label={`${t('language')}: ${LOCALE_NAMES[locale]}`} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z" /></svg>
        <span>{locale.toUpperCase()}</span>
      </button>
      {open && <ul className="langlist" aria-label={t('language')}>{LOCALES.map(l => <li key={l}><button type="button" lang={l} aria-pressed={l === locale} className={l === locale ? 'on' : ''} onClick={() => { setLocale(l); setOpen(false) }}>{LOCALE_NAMES[l]}{l === locale && <span aria-hidden="true"> ✓</span>}</button></li>)}</ul>}
    </div>
  )
}

function AlertsMenu({ unread, onRead }: { unread: number; onRead: () => void }) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = () => setOpen(true)
    addEventListener('openalerts', f)
    return () => removeEventListener('openalerts', f)
  }, [])
  useEffect(() => {
    if (!open) return
    document.documentElement.classList.add('noscroll')
    const down = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key)
    return () => { document.documentElement.classList.remove('noscroll'); document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div className="alertmenu" ref={box}>
      <button type="button" className="alertbtn" aria-label={unread > 0 ? `${t('alertsTitle')}: ${t('alertsUnread', { n: unread })}` : t('alertsTitle')} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name="bell" />
        {unread > 0 && <i className="reddot" aria-hidden="true" />}
      </button>
      {open && <AlertsPanel onRead={onRead} onClose={() => setOpen(false)} />}
    </div>
  )
}

function MoodMenu() {
  const { t, me, reload, locale } = useApp()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pet, setPet] = useState(petEnabled())
  const [share, setShare] = useState<{ id: MoodId; phase: SharePhase; dest?: Dest } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const cur = isMood(me.profile.mood) ? me.profile.mood : null
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])
  useEffect(() => { if (!open) setShare(null) }, [open])
  const run = async (id: MoodId, dest: Dest) => {
    setShare({ id, phase: 'busy', dest })
    let s: typeof import('./share.ts')
    try { s = await import('./share.ts') } catch { setShare({ id, phase: 'err', dest }); return }
    try {
      await s.publish(dest, id, { title: t(`mood_${id}` as Key), description: t('shareDesc'), locale, cta: t('shareCta') })
      setShare({ id, phase: 'done', dest })
    } catch (e) {
      if (e instanceof s.ShareError && e.code === 'noconn') {
        try { setPending(id, dest); const d = await import('./dm.ts'); await d.startConnect(me.did); return } catch { /* falls through to the error message */ }
      }
      setShare({ id, phase: 'err', dest })
    }
  }
  const resumed = useRef(false)
  useEffect(() => {
    if (resumed.current) return
    resumed.current = true
    const p = takePending()
    if (!p || p.id !== cur) return
    import('./dm.ts').then(d => { if (d.isConnected(me.did)) { setOpen(true); void run(p.id, p.dest) } }).catch(() => {})
  }, [])
  const choose = async (mood: string | null) => {
    if (busy) return
    if (mood) playMood(mood)
    setBusy(true)
    try {
      await api('mood', 'PUT', { mood })
      await reload()
      const o = shareOptions(mood)
      if (isMood(mood) && o.bsky) setShare({ id: mood, phase: 'ask' })
      else setOpen(false)
    } catch { /* the next reload shows the real state */ } finally { setBusy(false) }
  }
  return (
    <div className="moodmenu" ref={box}>
      <button type="button" className={cur ? 'moodbtn set' : 'moodbtn'} aria-label={t('moodTitle')} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {cur ? <MoodArt id={cur} /> : <MoodPlaceholder />}
      </button>
      {open && share && <ShareDialog id={share.id} phase={share.phase} mu={false} bsky={shareOptions(share.id).bsky} onGo={d => { void run(share.id, d) }} onNo={() => setOpen(false)} onRetry={() => { if (share.dest) void run(share.id, share.dest) }} />}
      {open && !share && <div className="moodlist" role="group" aria-label={t('moodTitle')}>
        <div className="moodfoot"><label className="mutualtoggle"><input type="checkbox" checked={pet} onChange={e => { setPet(e.target.checked); setPetEnabled(e.target.checked) }} /> {t('petToggle')}</label>{cur && <button type="button" className="ghost" disabled={busy} onClick={() => choose(null)}>{t('moodClear')}</button>}</div>
        <p className="moodhint">{t('moodHint')}</p>
        <div className="moodgrid" role="radiogroup" aria-label={t('moodTitle')}>{MOOD_IDS.map(x => <button key={x} type="button" role="radio" aria-checked={cur === x} className={cur === x ? 'moodopt on' : 'moodopt'} disabled={busy} onClick={() => choose(cur === x ? null : x)}><MoodArt id={x} /><span>{t(`mood_${x}` as Key)}</span></button>)}</div>
      </div>}
    </div>
  )
}
