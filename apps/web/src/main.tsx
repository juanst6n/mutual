import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { api, ApiError, appviewRef, C, Icon, Logo, madridYm, pickedKey, storage, translator, useApp, useLocale } from './app.tsx'
import { Onboarding, RenewSheet, Admin, Alerts, Shuffle, People, Deck, Landing, LegalPage, MatchOverlay, Matches, Settings, Signup } from './views.tsx'
import { LOCALES, type Key } from '../../../packages/i18n/index.ts'
import { newsUnread } from '../../../packages/core/news.ts'
import type { Page } from '../../../packages/i18n/legal.ts'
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

function Shell() {
  const [locale, setLocale] = useLocale()
  const t = translator(locale)
  const [hash, setHash] = useState(location.hash)
  const [me, setMe] = useState<any>(undefined)
  const [config, setConfig] = useState<{ contact: string; vapid: string; dev: boolean; maxSwipes: number; consentVersion?: string }>({ contact: '', vapid: '', dev: false, maxSwipes: 50 })
  const [error, setError] = useState(() => new URLSearchParams(location.search).get('error') ?? '')
  const [match, setMatch] = useState<string | null>(null)
  const [bump, setBump] = useState(0)
  const [dot, setDot] = useState(false)
  const [unread, setUnread] = useState(0)
  const [deckKey, setDeckKey] = useState(0)
  const [renew, setRenew] = useState(false)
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
    if (!me?.profile) { setUnread(0); return }
    api<{ unread: number }>('alerts/count').then(r => setUnread(r.unread + newsUnread(Number(storage.get('newsSeen')) || null) + (me.window.open && !me.window.renewed && storage.get('renewSeen') !== madridYm() ? 1 : 0))).catch(() => {})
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
    if (hash === '#/renew') { history.replaceState(null, '', location.pathname + location.search + '#/'); setHash('#/'); if (open) setRenew(true); return }
    if (open && storage.get('renewPrompt') !== madridYm()) { storage.set('renewPrompt', madridYm()); setRenew(true) }
  }, [me?.did, !!me?.profile, !!me?.profile?.wideAsked, hash, me?.window?.open, me?.window?.renewed])
  useEffect(() => { const p = new URLSearchParams(location.search); if (p.get('error')) history.replaceState(null, '', '/' + location.hash) }, [])
  const route = hash.replace(/^#\//, '')
  const legalPage = route.startsWith('legal/') ? (route.slice(6) as Page) : null
  let content: ReactNode
  let nav = false
  if (legalPage && ['how', 'privacy', 'conditions'].includes(legalPage)) content = <LegalPage page={legalPage} />
  else if (me === undefined) content = <main><div className="empty"><Shuffle /></div></main>
  else if (!me) content = <Landing />
  else if (!me.profile) content = <Signup />
  else {
    nav = true
    if (route === 'matches') content = <Matches reloadKey={bump} />
    else if (route === 'alerts') content = <Alerts onRead={() => setUnread(0)} />
    else if (route === 'settings') content = <Settings />
    else if (route === 'people') content = <People onMatch={setMatch} />
    else if (route === 'admin' && me.admin) content = <Admin />
    else content = <main className="deckpage"><Banner /><Deck key={deckKey} onMatch={setMatch} /></main>
  }
  const tab = route === 'matches' || route === 'settings' || route === 'alerts' ? route : 'deck'
  const tabs = [['deck', 'tabDeck', 'deck'], ['matches', 'tabMatches', 'matches'], ['alerts', 'tabAlerts', 'bell'], ['settings', 'tabSettings', 'settings']] as const
  return (
    <C.Provider value={{ t, locale, setLocale, me, reload, config, say }}>
      <header className="top">
        <div className="brand">
          <a className="brandsym" href="#/" aria-label={t('brand')}><Logo size={44} /></a>
          <div className="brandtxt">
            <a className="brandname" href="#/">{t('brand')}</a>
            <a className="brandhandle" href="https://mu.social/profile/mutual.eurosky.social" target="_blank" rel="noopener noreferrer">@mutual.eurosky.social</a>
          </div>
        </div>
        <div role="group" aria-label={t('language')} className="langs">{LOCALES.map(l => <button key={l} aria-pressed={l === locale} className={l === locale ? 'on' : ''} onClick={() => setLocale(l)}>{l.toUpperCase()}</button>)}</div>
      </header>
      {error && <p className="error notice" role="alert">{t(('err_' + error) as Key)}</p>}
      {content}
      {nav && <nav className="tabs" aria-label={t('brand')}>{tabs.map(([r, k, icon]) => <a key={r} href={`#/${r === 'deck' ? '' : r}`} aria-current={tab === r ? 'page' : undefined}><span className="ico"><Icon name={icon} />{r === 'matches' && dot && <i className="dot" role="img" aria-label={t('newMatch')} />}{r === 'alerts' && unread > 0 && <i className="cnt" role="img" aria-label={t('alertsUnread', { n: unread })}>{unread > 9 ? '9+' : unread}</i>}</span>{t(k)}</a>)}</nav>}
      {nav && me.profile && !me.profile.wideAsked && !me.profile.suspended && !match && <Onboarding onDone={on => { if (on) setDeckKey(k => k + 1) }} />}
      {renew && nav && me.profile?.wideAsked && !match && <RenewSheet onClose={() => setRenew(false)} />}
      {match && <MatchOverlay did={match} onClose={() => { setMatch(null); setBump(b => b + 1) }} />}
    </C.Provider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Shell /></StrictMode>)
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
