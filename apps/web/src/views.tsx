import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { inApp, iosShell } from './native.ts'
import { createPortal } from 'react-dom'
import { SwipeRow } from './swipe.tsx'
import { COUNTRIES, LANGS, MAX_LANGS, MAX_PREF_COUNTRIES, displayName } from '../../../packages/core/geo.ts'
import { NEWS, NEWS_DEFAULT_SEEN, type NewsItem } from '../../../packages/core/news.ts'
import { canMessage } from '../../../packages/core/chat.ts'
import { api, clubConvos, ApiError, myChat, fetchPosts, type PostsResult, enablePush, pushSupported, dropNativePush, feedbackLinks, FEEDBACK_HANDLE, testPush, fmtDate, followsPage, searchPeople, pickedKey, type Person, BskyMark, Icon, loadGraph, relFor, type Rel, Logo, madridYm, profilesFor, publicProfile, reducedMotion, storage, useAction, useApp } from './app.tsx'
import { HOBBIES } from '../../../packages/core/hobbies.ts'
import { offensive } from '../../../packages/core/filter.ts'
import { isMood, type MoodId } from '../../../packages/core/moods.ts'
import { CLUB_GENERAL } from '../../../packages/core/clubs.ts'
import { MoodArt } from './moods.tsx'
import { arrange } from '../../../packages/core/pokes.ts'
import { lockDisable, lockEnable, lockEnabled, lockSupported, lockVerify } from './lock.ts'
import { buzz, isUnlocked, onUnlock, playMood, playSound, setSoundEnabled, soundEnabled } from './sound.ts'
import { APP_VERSION } from '../../../packages/core/version.ts'
import type { Key, Locale } from '../../../packages/i18n/index.ts'
import { hobbyName, newsText } from '../../../packages/i18n/web.ts'
import type { Page } from '../../../packages/i18n/legal.ts'

export const Pill = ({ on, children, onClick, label }: { on: boolean; children: ReactNode; onClick: () => void; label?: string }) =>
  <button type="button" role="checkbox" aria-checked={on} aria-label={label} className={on ? 'chip on' : 'chip'} onClick={onClick}>{on && <Icon name="check" />}{children}</button>

export function ISheet({ title, onClose, children, full }: { title: string; onClose: () => void; children: ReactNode; full?: boolean }) {
  const { t } = useApp()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', k)
    const h = document.documentElement; h.classList.add('sheetopen')
    box.current?.focus()
    return () => { removeEventListener('keydown', k); h.classList.remove('sheetopen') }
  }, [])
  return createPortal(
    <div className="isheet-wrap" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={box} tabIndex={-1} className={'isheet' + (full ? ' full' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="isheet-head"><i className="grab" aria-hidden="true" /><h2>{title}</h2><button type="button" className="iclose" aria-label={t('close')} title={t('close')} onClick={onClose}><Icon name="x" /></button></div>
        <div className="isheet-body">{children}</div>
      </div>
    </div>, document.body)
}

export function Landing() {
  const { t, config, reload } = useApp()
  const [handle, setHandle] = useState('')
  const [dev, setDev] = useState('tester')
  const [busy, act] = useAction()
  const [lerr, setLerr] = useState('')
  const lref = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (lerr) lref.current?.scrollIntoView({ block: 'center', behavior: 'auto' }) }, [lerr])
  const [info, setInfo] = useState(false)
  const submit = (e: React.FormEvent) => { e.preventDefault(); setLerr(''); act(async () => { try { location.href = (await api('auth/start', 'POST', { handle })).url } catch (x) { setLerr(x instanceof ApiError ? (x.code === 'offline' ? 'server' : x.code) : 'server') } }) }
  if (iosShell()) return (
    <main className="landing ilanding">
      <div className="orbs" aria-hidden="true"><i className="o1" /><i className="o2" /><i className="o3" /></div>
      <div className="ihero"><Logo size={92} /><h1>{t('tagline')}</h1></div>
      <form className="iform" onSubmit={submit}>
        <label className="sr" htmlFor="ihandle">{t('handle')}</label>
        <input id="ihandle" autoCapitalize="none" autoCorrect="off" autoComplete="username" spellCheck={false} required placeholder={t('handlePlaceholder')} aria-describedby="ihint" value={handle} onChange={e => setHandle(e.target.value)} />
        <p id="ihint" className="sr">{t('handleHint')}</p>
        <button className="primary big" disabled={busy}>{t('login')}</button>
        {lerr && <p className="error" role="alert" ref={lref}>{t(('err_' + lerr) as Key)}</p>}
      </form>
      {config.dev && <form className="iform dev" onSubmit={e => { e.preventDefault(); act(async () => { await api('dev/login', 'POST', { did: 'did:dev:' + dev }); await reload() }) }}>
        <input aria-label="DID" value={dev} onChange={e => setDev(e.target.value.replace(/[^a-z0-9-]/g, ''))} />
        <button className="glassbtn" disabled={busy}>{t('devLogin')}</button>
      </form>}
      <nav className="ilinks" aria-label={t('before')}>
        <button type="button" className="glassbtn" onClick={() => setInfo(true)}>{t('before')}</button>
        <a href="#/legal/privacy">{t('privacy')}</a><a href="#/legal/conditions">{t('conditions')}</a>
      </nav>
      {info && <ISheet title={t('before')} onClose={() => setInfo(false)}>
        <ol className="steps">{(['how1', 'how2', 'how3', 'how4'] as Key[]).map((k, i) => <li key={k}><b>{i + 1}</b><span>{t(k)}</span></li>)}</ol>
        <ul className="facts">{(['reads', 'writes', 'server', 'graphInfo', 'revealInfo', 'outside', 'adults'] as Key[]).map(k => <li key={k}>{t(k)}</li>)}</ul>
        <p className="muted small">{t('independent')}</p>
        <LegalLinks />
      </ISheet>}
    </main>
  )
  return (
    <main className="landing">
      <div className="orbs" aria-hidden="true"><i className="o1" /><i className="o2" /><i className="o3" /></div>
      <h1>{t('tagline')}</h1>
      <ol className="steps">{(['how1', 'how2', 'how3', 'how4'] as Key[]).map((k, i) => <li key={k}><b>{i + 1}</b><span>{t(k)}</span></li>)}</ol>
      <form className="panel" onSubmit={e => { e.preventDefault(); setLerr(''); act(async () => { try { location.href = (await api('auth/start', 'POST', { handle })).url } catch (x) { setLerr(x instanceof ApiError ? (x.code === 'offline' ? 'server' : x.code) : 'server') } }) }}>
        <label>{t('handle')}<input autoCapitalize="none" autoCorrect="off" autoComplete="username" spellCheck={false} required placeholder={t('handlePlaceholder')} value={handle} onChange={e => setHandle(e.target.value)} /></label>
        <p className="muted small">{t('handleHint')}</p>
        <button className="primary big" disabled={busy}>{t('login')}</button>
        {lerr && <p className="error" role="alert" ref={lref}>{t(('err_' + lerr) as Key)}</p>}
      </form>
      <Install />
      {config.dev && <form className="panel" onSubmit={e => { e.preventDefault(); act(async () => { await api('dev/login', 'POST', { did: 'did:dev:' + dev }); await reload() }) }}>
        <label>DID de desarrollo<input value={dev} onChange={e => setDev(e.target.value.replace(/[^a-z0-9-]/g, ''))} /></label>
        <button className="ghost" disabled={busy}>{t('devLogin')}</button>
      </form>}
      <h2>{t('before')}</h2>
      <ul className="facts">{(['reads', 'writes', 'server', 'graphInfo', 'revealInfo', 'outside', 'adults'] as Key[]).map(k => <li key={k}>{t(k)}</li>)}</ul>
      <p className="muted small">{t('independent')}</p>
      <LegalLinks />
    </main>
  )
}

export const LegalLinks = () => {
  const { t, locale, config } = useApp()
  return <><footer><a className="fbk" href={feedbackLinks.bluesky} target="_blank" rel="noopener noreferrer">{t('feedbackShort')}</a>{(['how', 'privacy', 'conditions'] as Page[]).map(p => <a key={p} href={`#/legal/${p}`}>{t(p)}</a>)}<a href="https://github.com/juanst6n/mutual" target="_blank" rel="noopener noreferrer">{t('sourceCode')}</a></footer></>
}

export const MutualToggle = ({ on, disabled, onChange }: { on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) => {
  const { t } = useApp()
  return <label className="mutualtoggle"><input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={e => onChange(e.target.checked)} /><span>{t('mutualOnly')} <small>{t('mutualOnlyHint')}</small></span></label>
}

export const NearToggle = ({ on, disabled, onChange }: { on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) => {
  const { t } = useApp()
  const box = useRef<HTMLLabelElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => {
      el.removeAttribute('data-short')
      const tx = el.querySelector('span')
      if (tx && tx.scrollWidth > tx.clientWidth + 1) el.setAttribute('data-short', '1')
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    void document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [])
  return <label ref={box} className="mutualtoggle"><input type="checkbox" role="switch" aria-label={t('nearOnly')} checked={on} disabled={disabled} onChange={e => onChange(e.target.checked)} /><span>{t('nearOnly')}</span></label>
}

export function CodePicker({ title, hint, options, value, max, kind, onChange }: { title: string; hint: string; options: string[]; value: string[]; max: number; kind: 'region' | 'language'; onChange: (v: string[]) => void }) {
  const { t, locale } = useApp()
  const rest = useMemo(() => options.filter(c => !value.includes(c)).map(c => [c, displayName(c, kind, locale)] as const).sort((a, b) => a[1].localeCompare(b[1], locale)), [options, value, kind, locale])
  return (
    <fieldset>
      <legend>{title}</legend>
      <p className="muted small">{hint}</p>
      {!!value.length && <div className="chips">{value.map(c => <Pill key={c} on label={`${t('removeItem')}: ${displayName(c, kind, locale)}`} onClick={() => onChange(value.filter(x => x !== c))}>{displayName(c, kind, locale)}</Pill>)}</div>}
      {value.length < max && <select aria-label={title} value="" onChange={e => { if (e.target.value) onChange([...value, e.target.value]) }}><option value="">{t('addPlaceholder')}</option>{rest.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>}
    </fieldset>
  )
}

export function LegalPage({ page }: { page: Page }) {
  const { t, locale, config } = useApp()
  const [legal, setLegal] = useState<typeof import('../../../packages/i18n/legal.ts').legal | null>(null)
  useEffect(() => { let on = true; import('../../../packages/i18n/legal.ts').then(m => { if (on) setLegal(() => m.legal) }, () => {}); return () => { on = false } }, [])
  return <main><p><a className="btn ghost" href="#/">{t('back')}</a></p><h1>{t(page)}</h1>{!legal && <p className="muted" role="status">{t('loading')}</p>}{legal && legal(locale, page, config.contact).map(([h, b]) => <section key={h}><h2>{h}</h2><p><AtlasText text={b} /></p></section>)}<LegalLinks /></main>
}

export function HobbyPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { t, locale } = useApp()
  return (
    <fieldset>
      <legend>{t('hobbiesTitle')}</legend>
      <p className="muted" aria-live="polite">{t('hobbiesHint')} {value.length} {t('selected')}.</p>
      <div className="chips">{HOBBIES.map(h => {
        const on = value.includes(h[0])
        return <Pill key={h[0]} on={on} onClick={() => { if (!on && h[0] === 'naturismo' && !confirm(t('sensitiveHobby'))) return; onChange(on ? value.filter(x => x !== h[0]) : [...value, h[0]]) }}>{hobbyName(h[0], locale)}</Pill>
      })}</div>
    </fieldset>
  )
}

export function ModePicker({ presencial, virtual, onChange, hideTitle }: { presencial: boolean; virtual: boolean; onChange: (p: boolean, v: boolean) => void; hideTitle?: boolean }) {
  const { t } = useApp()
  return (
    <fieldset>
      <legend className={hideTitle ? 'sr' : ''}>{t('modeTitle')}</legend>
      {hideTitle && <p className="lede">{t('joinHint')}</p>}
      <div className="modes">
        <button type="button" role="checkbox" aria-checked={presencial} className={presencial ? 'mode on' : 'mode'} onClick={() => onChange(!presencial, virtual)}><Icon name="person" />{t('presencial')}</button>
        <button type="button" role="checkbox" aria-checked={virtual} className={virtual ? 'mode on' : 'mode'} onClick={() => onChange(presencial, !virtual)}><Icon name="globe" />{t('virtual')}</button>
      </div>
      {!hideTitle && <p className="muted small">{t('modeHint')}</p>}
    </fieldset>
  )
}

export function Signup() {
  const { t, reload } = useApp()
  const [p, setP] = useState(false)
  const [v, setV] = useState(false)
  const [c, setC] = useState({ adult: false, privacy: false, consent: false, monthly: false })
  const [busy, act] = useAction()
  const ready = (p || v) && c.adult && c.privacy && c.consent && c.monthly
  return (
    <main>
      <h1>{t('joinTitle')}</h1>
      <ModePicker presencial={p} virtual={v} onChange={(a, b) => { setP(a); setV(b) }} hideTitle />
      <div className="checks">
        {([['adult', 'adult'], ['privacy', 'privacyRead'], ['consent', 'terms'], ['monthly', 'monthly']] as const).map(([k, key]) =>
          <label className="check" key={k}><input type="checkbox" checked={c[k]} onChange={e => setC({ ...c, [k]: e.target.checked })} /><span>{t(key)}{k === 'privacy' && <> <a href="#/legal/privacy">{t('privacy')}</a></>}{k === 'consent' && <> <a href="#/legal/conditions">{t('conditions')}</a></>}</span></label>)}
      </div>
      <p className="muted small">{t('revealInfo')}</p>
      <p className="muted small">{t('ageNote')} {t('hobbiesLater')}</p>
      <button className="primary big sticky" disabled={busy || !ready} onClick={() => act(async () => { await api('profile', 'PUT', { presencial: p, virtual: v, hobbies: [], adult: c.adult, privacy: c.privacy, consent: c.consent, monthly: c.monthly }); await reload(); location.hash = '#/people' })}>{t('joinGo')}</button>
      <LegalLinks />
    </main>
  )
}

const ATLAS_URL = 'https://atls.city'

function AtlasText({ text }: { text: string }) {
  const word = text.includes('atls.city') ? 'atls.city' : 'ATlas'
  const i = text.indexOf(word)
  if (i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<a href={ATLAS_URL} target="_blank" rel="noopener noreferrer">{word}</a>{text.slice(i + word.length)}</>
}

export function Onboarding({ onDone, replay, onClose }: { onDone: (wide: boolean) => void; replay?: boolean; onClose?: () => void }) {
  const { t, me, say, reload, locale } = useApp()
  const p = me.profile
  const TOTAL = 4
  const [step, setStep] = useState(0)
  const [wide, setWide] = useState(!!replay && !!p.wide)
  const [langs, setLangs] = useState<string[]>(p.langs ?? [])
  const [country, setCountry] = useState<string>(p.country ?? '')
  const [busy, act] = useAction()
  const ref = useRef<HTMLDivElement>(null)
  const countries = useMemo(() => COUNTRIES.map(c => [c, displayName(c, 'region', locale)] as const).sort((a, b) => a[1].localeCompare(b[1], locale)), [locale])
  useEffect(() => { ref.current?.querySelector<HTMLElement>('h2')?.focus() }, [step])
  useEffect(() => {
    if (!replay) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose?.() }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [replay])
  const saveComm = () => act(async () => {
    if (langs.length || country) { await api('profile', 'PUT', { presencial: p.presencial, virtual: p.virtual, hobbies: p.hobbies, country: country || null, prefCountries: p.prefCountries ?? [], langs }); await reload() }
    setStep(2)
  })
  const finish = (toSettings: boolean) => act(async () => {
    if (!replay || wide !== !!p.wide) await api('wide', 'PUT', { on: wide })
    await reload()
    if (toSettings) location.hash = '#/settings'
    onDone(wide)
    onClose?.()
  })
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="ob-title" ref={ref}>
      <div className="sheet">
        <div className="sheet-body">
          <div className="obtop">
            {step > 0 ? <button type="button" className="ghost obback" disabled={busy} onClick={() => setStep(step - 1)}>{t('back')}</button> : <span />}
            <span className="obright"><span className="muted small" aria-live="polite">{t('obStep', { n: step + 1, total: TOTAL })}</span>{replay && <button type="button" className="ghost obback xbtn" disabled={busy} onClick={() => onClose?.()} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>}</span>
          </div>
          <div className="obdots" aria-hidden="true">{Array.from({ length: TOTAL }, (_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
          {step === 0 && <>
            <h2 id="ob-title" tabIndex={-1}>{t('wideTitle')}</h2>
            <p>{t('wideText')}</p>
            <p className="muted small">{t('wideNote')}</p>
          </>}
          {step === 1 && <>
            <h2 id="ob-title" tabIndex={-1}>{t('obLangTitle')}</h2>
            <p className="muted">{t('obLangText')}</p>
            <CodePicker title={t('langsTitle')} hint={t('langsHint', { n: MAX_LANGS })} options={LANGS} value={langs} max={MAX_LANGS} kind="language" onChange={setLangs} />
            <fieldset>
              <legend>{t('countryTitle')}</legend>
              <p className="muted small">{t('countryHint')}</p>
              <select aria-label={t('countryTitle')} value={country} onChange={e => setCountry(e.target.value)}><option value="">{t('countryNone')}</option>{countries.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
            </fieldset>
          </>}
          {step === 2 && <>
            <h2 id="ob-title" tabIndex={-1}>{t('atlasTitle')}</h2>
            <AtlasPanel bare />
          </>}
          {step === 3 && <>
            <h2 id="ob-title" tabIndex={-1}>{t('obMoreTitle')}</h2>
            <p>{t('obMoreText')}</p>
            <ul className="oblist">{(['obMore1', 'obMore2', 'obMore3', 'obMore4'] as const).map(k => <li key={k}>{t(k)}</li>)}</ul>
          </>}
        </div>
        {step === 0 && <div className="obactions">
          <button className="primary big" onClick={() => { setWide(true); setStep(1) }}>{t('wideYes')}</button>
          <button className="ghost" onClick={() => { setWide(false); setStep(1) }}>{t('wideNo')}</button>
        </div>}
        {step === 1 && <div className="obactions">
          <button className="primary big" disabled={busy} onClick={saveComm}>{t('obNext')}</button>
          <button className="ghost" disabled={busy} onClick={() => setStep(2)}>{t('obSkip')}</button>
        </div>}
        {step === 2 && <div className="obactions">
          <button className={p.cityOn ? 'primary big' : 'ghost'} disabled={busy} onClick={() => setStep(3)}>{p.cityOn ? t('obNext') : t('obSkip')}</button>
        </div>}
        {step === 3 && <div className="obactions">
          <button className="primary big" disabled={busy} onClick={() => finish(true)}>{t('obSettings')}</button>
          <button className="ghost" disabled={busy} onClick={() => finish(false)}>{t('obStart')}</button>
        </div>}
      </div>
    </div>
  )
}

const FEAT_KEY = 'featClub1'
export function FeaturedClubSheet() {
  const { t } = useApp()
  const [busy, act] = useAction()
  const [club, setClub] = useState<{ id: string; name: string; mascot: string } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (storage.get(FEAT_KEY)) return
    let ok = true
    api<{ club: { id: string; name: string; mascot: string } | null; member?: boolean; available?: boolean }>('clubs/featured').then(r => {
      if (!ok || !r.club) return
      if (!r.available) { storage.set(FEAT_KEY, '1'); return }
      setClub(r.club)
    }).catch(() => {})
    return () => { ok = false }
  }, [])
  useEffect(() => { if (club) ref.current?.querySelector<HTMLElement>('button.primary')?.focus() }, [club])
  if (!club) return null
  const close = () => { storage.set(FEAT_KEY, '1'); setClub(null) }
  const join = () => act(async () => { await api(`clubs/${club.id}/join`, 'POST'); storage.set(FEAT_KEY, '1'); setClub(null); location.hash = '#/clubs/' + club.id })
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="feat-title" ref={ref} onKeyDown={e => { if (e.key === 'Escape') close() }}>
      <div className="sheet">
        <div className="sheet-body feat">
          <span className="feat-art" aria-hidden="true"><MoodArt id={club.mascot as MoodId} /></span>
          <p className="muted small">{t('featKicker')}</p>
          <h2 id="feat-title">{club.name}</h2>
          <p>{t('featText')}</p>
          <button type="button" className="primary big" disabled={busy} onClick={join}>{t('featJoin')}</button>
          <button type="button" className="ghost" disabled={busy} onClick={close}>{t('featLater')}</button>
        </div>
      </div>
    </div>
  )
}

export function ConsentSheet() {
  const { t, config, reload } = useApp()
  const [a, setA] = useState(false)
  const [b, setB] = useState(false)
  const [busy, act] = useAction()
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="rc-title">
      <div className="sheet">
        <div className="sheet-body">
          <h2 id="rc-title">{t('reconsentTitle')}</h2>
          <p>{t('reconsentText')}</p>
          <label className="check"><input type="checkbox" checked={a} onChange={e => setA(e.target.checked)} /><span>{t('privacyRead')} <a href="#/legal/privacy">{t('privacy')}</a></span></label>
          <label className="check"><input type="checkbox" checked={b} onChange={e => setB(e.target.checked)} /><span>{t('terms')} <a href="#/legal/conditions">{t('conditions')}</a></span></label>
          <button type="button" className="primary big" disabled={busy || !a || !b} onClick={() => act(async () => { await api('consent', 'POST', { accept: true, privacy: true, version: config.consentVersion }); await reload() })}>{t('reconsentGo')}</button>
        </div>
      </div>
    </div></Portal>
  )
}

export function RenewSheet({ onClose }: { onClose: () => void }) {
  const { t, me, reload } = useApp()
  const [busy, act] = useAction()
  const [done, setDone] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const days = me.window.daysLeft
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button.primary')?.focus() }, [done])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  const renew = () => act(async () => { await api('renew', 'POST'); await reload(); setDone(true) })
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="renew-title" ref={ref}>
      <div className="sheet">
        <div className="sheet-body">
          <div className="orbs small" aria-hidden="true"><i className="o1" /><i className="o2" /></div>
          {done ? <>
            <h2 id="renew-title">{t('renewed')}</h2>
            <button className="primary big xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>
          </> : <>
            <h2 id="renew-title">{t('renewTitle')}</h2>
            <p><strong>{t(days === 1 ? 'windowDay' : 'windowDays', { n: days })}</strong></p>
            <p>{t('renewText')}</p>
            <button className="primary big" disabled={busy} onClick={renew}>{t('renew')}</button>
            <button className="ghost" disabled={busy} onClick={onClose}>{t('renewLater')}</button>
          </>}
        </div>
      </div>
    </div>
  )
}

export function useRel(): (did: string) => Rel | null {
  const { me } = useApp()
  const [, bump] = useState(0)
  useEffect(() => { let ok = true; loadGraph(me.did).then(() => { if (ok) bump(n => n + 1) }).catch(() => {}); return () => { ok = false } }, [me.did])
  return (d: string) => relFor(me.did, d)
}

export function RelTag({ rel }: { rel: Rel | null }) {
  const { t } = useApp()
  if (!rel || rel === 'none') return null
  const k = rel === 'follows' ? 'relFollows' : rel === 'mutual' ? 'relMutual' : rel === 'ifollow' ? 'relIFollow' : 'relNone'
  return <span className={`relt ${rel}`} role="img" aria-label={t(`${k}Long` as Key)}>{t(k as Key)}</span>
}


const MOD_REASONS = ['acoso', 'amenazas', 'sexual', 'suplantacion', 'spam', 'menor', 'datos_personales', 'discriminacion', 'fraude', 'otro'] as const

export function ModerationSheet({ did, name, msg, onClose }: { did: string; name: string; msg?: { convo: string; id: string }; onClose: () => void }) {
  const { t, me } = useApp()
  const [reason, setReason] = useState<string>('acoso')
  const [detail, setDetail] = useState('')
  const [sendB, setSendB] = useState(true)
  const [blockM, setBlockM] = useState(false)
  const [blockB, setBlockB] = useState(false)
  const [done, setDone] = useState('')
  const [dm, setDm] = useState<typeof import('./dm.ts') | null>(null)
  const [conn, setConn] = useState(false)
  const [busy, act] = useAction()
  useEffect(() => { import('./dm.ts').then(m => { setDm(m); setConn(m.isConnected(me.did)) }).catch(() => {}) }, [me.did])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true) }, [onClose])
  const short = reason === 'otro' && detail.trim().length < 3
  const doBlock = async () => { await api('block', 'POST', { did }); if (blockB && dm && conn) await dm.blockOnBluesky(did) }
  const report = () => act(async () => {
    await api('report', 'POST', reason === 'otro' ? { did, reason, detail } : { did, reason })
    let ok = true
    if (msg && sendB && dm && conn) ok = await dm.reportMessage(msg.convo, msg.id, did, reason, reason === 'otro' ? detail : undefined)
    if (blockM) await doBlock()
    setDone(t(ok ? 'modDone' : 'modBskyFail'))
  })
  const only = () => act(async () => { await doBlock(); setDone(t('modBlockedDone')) })
  const bskyCheck = (on: boolean, set: (v: boolean) => void, key: Key) => conn ? <label className="check"><input type="checkbox" checked={on} onChange={e => set(e.target.checked)} /><span>{t(key)}</span></label> : null
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="mod-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet">
        <div className="sheet-body">
          <div className="phead"><div className="who"><h2 id="mod-title">{t('modTitle', { name })}</h2></div><button type="button" className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>
          {done ? <><p role="status">{done}</p><button type="button" className="primary" onClick={onClose}>{t('close')}</button></> : <>
            <label>{t('reason')}<select value={reason} onChange={e => setReason(e.target.value)}>{MOD_REASONS.map(r => <option key={r} value={r}>{t(r as Key)}</option>)}</select></label>
            {reason === 'otro' && <label>{t('reportDetail')}<textarea className="reportdetail" rows={4} maxLength={500} value={detail} onChange={e => setDetail(e.target.value)} aria-describedby="mdh" /><span id="mdh" className="muted small">{t('reportDetailHint')} {detail.length}/500</span></label>}
            {!!msg && bskyCheck(sendB, setSendB, 'modSendBsky')}
            <label className="check"><input type="checkbox" checked={blockM} onChange={e => setBlockM(e.target.checked)} /><span>{t('modBlockToo')}</span></label>
            {blockM && bskyCheck(blockB, setBlockB, 'modBlockBsky')}
            <p className="muted small">{t('reportNotice')}</p>
            <div className="row"><button type="button" className="primary" disabled={busy || short} onClick={report}>{t('report')}</button><button type="button" className="ghost" disabled={busy} onClick={only}>{t('modBlockOnly')}</button></div>
            {!blockM && bskyCheck(blockB, setBlockB, 'modBlockBsky')}
          </>}
        </div>
      </div>
    </div></Portal>
  )
}

function ClubMembers({ convo, onClose }: { convo: string; onClose: () => void }) {
  const { t, me } = useApp()
  const [list, setList] = useState<{ did: string; role: string; name: string; handle: string; avatar?: string }[] | null>(null)
  const [err, setErr] = useState(false)
  const [prof, setProf] = useState<any>(null)
  const [modT, setModT] = useState<{ did: string; name: string } | null>(null)
  useEffect(() => {
    let ok = true
    ;(async () => {
      try {
        const d = await api<any>('clubs')
        const c = (Array.isArray(d?.clubs) ? d.clubs : []).find((x: any) => x?.convoId === convo)
        if (!c) throw new Error('none')
        const x = await api<any>('clubs/' + c.id)
        const ps = await profilesFor(x.members.map((m: any) => m.did))
        if (!ok) return
        setList(x.members.map((m: any) => { const p: any = ps.get(m.did); return { did: m.did, role: m.role, name: p?.name || p?.handle || '', handle: p?.handle || '', avatar: p?.avatar } }))
      } catch { if (ok) setErr(true) }
    })()
    return () => { ok = false }
  }, [convo])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !prof) { e.stopPropagation(); onClose() } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true) }, [onClose, prof])
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="cm-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet psheet">
        <div className="sheet-body">
          <div className="phead"><div className="who"><h2 id="cm-title">{t('clubMembersTitle')}</h2>{list && <p className="muted">{t('clubMembersN', { n: list.length })}</p>}</div><button type="button" className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>
          {!list && !err && <p className="muted" role="status">{t('loading')}</p>}
          {err && <p className="muted" role="alert">{t('dmError')}</p>}
          {list && <ul className="cmlist">{list.map(m => <li key={m.did}><button type="button" onClick={() => setProf({ did: m.did, profile: m.handle ? { name: m.name, handle: m.handle, avatar: m.avatar } : undefined })}>
            {m.avatar ? <img className="avatar" src={m.avatar} alt="" /> : <span className="avatar" aria-hidden="true">{(m.name || '?')[0]?.toUpperCase()}</span>}
            <span className="cmtxt"><b>{m.did === me.did ? t('pchYou') : m.name || t('someone')}</b>{!!m.handle && <small>@{m.handle}</small>}</span>
            {m.role === 'mod' && <small className="cmrole">{t('clubModTag')}</small>}
          </button>{m.did !== me.did && <button type="button" className="ghost xbtn cmmod" aria-label={t('modMsgAct')} title={t('modMsgAct')} onClick={() => setModT({ did: m.did, name: m.name || m.handle || t('someone') })}><Icon name="flag" /></button>}</li>)}</ul>}
        </div>
      </div>
    </div>{prof && <ProfileSheet card={prof} onClose={() => setProf(null)} />}{modT && <ModerationSheet did={modT.did} name={modT.name} onClose={() => setModT(null)} />}</Portal>
  )
}

function Linked({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    const i = m.index ?? 0
    const mt = m[0].match(/^(.*?)([.,;:!?)\]]*)$/s)
    const u = mt?.[1] ?? m[0], tail = mt?.[2] ?? ''
    let ok = u.length > 8
    try { if (ok) { const x = new URL(u); ok = x.protocol === 'https:' || x.protocol === 'http:' } } catch { ok = false }
    if (!ok) continue
    if (i > last) parts.push(text.slice(last, i))
    parts.push(<a key={i} className="dmlink" href={u} target="_blank" rel="noopener noreferrer nofollow ugc" onClick={e => e.stopPropagation()}>{u}</a>)
    if (tail) parts.push(tail)
    last = i + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts.length ? parts : text}</>
}

export function DmSheet({ did, name, group, onProfile, onClose, pin, canPin, onPin }: { did: string; name: string; group?: string; onProfile?: () => void; onClose: () => void; pin?: string; canPin?: boolean; onPin?: (text: string | null) => Promise<void> }) {
  const { t, me } = useApp()
  const [pinned, setPinned] = useState(pin ?? '')
  useEffect(() => { setPinned(pin ?? '') }, [pin])
  const doPin = async (x: string | null) => { if (!onPin) return; try { await onPin(x); setPinned(x ?? '') } catch {} setPick(null) }
  const [dm, setDm] = useState<typeof import('./dm.ts') | null>(null)
  const [conn, setConn] = useState(false)
  const [can, setCan] = useState<boolean | null>(null)
  const [convo, setConvo] = useState<string | null>(null)
  const [msgs, setMsgs] = useState<import('./dm.ts').Msg[] | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [modT, setModT] = useState<{ did: string; name: string; msg: { convo: string; id: string } } | null>(null)
  const [off, setOff] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  const [wait, setWait] = useState(false)
  const [pchIn, setPchIn] = useState<string[] | null>(null)
  const [members, setMembers] = useState(false)
  const [who, setWho] = useState<Map<string, string>>(new Map())
  const ref = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { import('./dm.ts').then(m => { setDm(m); setConn(m.isConnected(me.did)) }).catch(() => setErr(true)) }, [me.did])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  useEffect(() => {
    if (!dm || !conn) return
    let alive = true, id: string | null = null
    const pull = async (first: boolean) => {
      try {
        if (first && group) { await dm.acceptConvo(group); if (!alive) return; setCan(true); id = group; setConvo(group) }
        else if (first) { const o = await dm.open(did); if (!alive) return; setCan(o.can); id = o.convo; setConvo(o.convo); if (!o.convo) { setMsgs([]); return } }
        if (!id) return
        if (first) void dm.markRead(id)
        const m = await dm.messages(id, me.did); if (!alive) return
        setMsgs(m); setErr(false); setWait(false); if (m.length && !first) void dm.markRead(id)
      } catch { if (alive) { if (!dm.isConnected(me.did)) { setConn(false); return } if (group) { setWait(true); setErr(false) } else setErr(true); setMsgs(x => x ?? []) } }
    }
    void pull(true)
    const iv = setInterval(() => { if (!document.hidden) void pull(false) }, 8000)
    return () => { alive = false; clearInterval(iv) }
  }, [dm, conn, did, group, me.did])
  useEffect(() => {
    if (!group || !msgs) return
    const need = [...new Set(msgs.filter(m => !m.mine && m.from && !who.has(m.from)).map(m => m.from))]
    if (need.length) profilesFor(need).then(ps => setWho(w => { const n = new Map(w); for (const d of need) n.set(d, ps.get(d)?.name || ps.get(d)?.handle || d.slice(0, 18) + '…'); return n }))
  }, [group, msgs])
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }) }, [msgs?.length])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const v = text.trim()
    if (!dm || !v || busy) return
    if (offensive(v)) { setOff(true); return }
    setOff(false)
    setBusy(true); setErr(false)
    try { const id = group ? (await dm.sendTo(group, v), group) : await dm.send(did, convo, v); setConvo(id); setText(''); setMsgs(await dm.messages(id, me.did)) } catch { setErr(true) }
    setBusy(false)
  }
  const react = async (m: import('./dm.ts').Msg, v: string) => {
    if (!dm || !convo) return
    const same = m.reactions.some(r => r.mine && r.value === v)
    setPick(null)
    setMsgs(cur => cur && cur.map(x => x.id !== m.id ? x : { ...x, reactions: same ? x.reactions.map(r => r.value === v ? { ...r, count: r.count - 1, mine: false } : r).filter(r => r.count > 0) : x.reactions.some(r => r.value === v) ? x.reactions.map(r => r.value === v ? { ...r, count: r.count + 1, mine: true } : r) : [...x.reactions, { value: v, count: 1, mine: true }] }))
    try { await (same ? dm.unreact : dm.react)(convo, m.id, v); setMsgs(await dm.messages(convo, me.did)) } catch { setErr(true) }
  }
  const connect = () => { if (!dm) return; setErr(false); dm.startConnect(me.did).catch(() => setErr(true)) }
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="dm-title" ref={ref}>
      <div className="sheet dmsheet">
        <div className="sheet-body">
          <div className="dmhead"><h2 id="dm-title" className="dmname"><svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4.5 7.5 7.5 6 7.5-6" /></svg><span className="sr">{group ? t('clubChat') : t('dmTitle')} · </span>{name}</h2><span className="dmacts">{!!group && <button type="button" className="ghost xbtn" aria-haspopup="dialog" aria-label={t('clubMembersTitle')} title={t('clubMembersTitle')} onClick={() => setMembers(true)}><Icon name="clubs" /></button>}{!group && <button type="button" className="ghost pchbtn" aria-haspopup="dialog" onClick={() => setPchIn([])}>{t('chTitle')}</button>}<button type="button" className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></span></div>
          {!conn && <>
            <p className="muted">{t('dmConnectText')}</p>
            <button type="button" className="primary big" disabled={!dm} onClick={connect}>{t('dmConnect')}</button>
          </>}
          {conn && <>
            {!!group && !!pinned && <div className="dmpin" role="note"><b>{t('dmPinned')}</b><p><Linked text={pinned} /></p>{canPin && <button type="button" className="ghost" onClick={() => void doPin(null)}>{t('dmUnpin')}</button>}</div>}
            <div className="dmlist" ref={list} role="log" aria-live="polite" aria-label={t('dmTitle')}>
              {msgs === null && <p className="muted small">{t('loading')}</p>}
              {msgs?.length === 0 && !wait && <p className="muted small">{t('dmEmpty')}</p>}
              {msgs?.map((m, i) => <div key={m.id} className={(m.mine ? 'dmrow me' : 'dmrow') + (pick === m.id ? ' picking' : '')}>
                {!!group && !m.mine && m.from !== msgs[i - 1]?.from && <span className="dmfrom">{who.get(m.from) ?? ''}</span>}
                <div role="button" tabIndex={0} className={m.mine ? 'dmmsg me' : 'dmmsg'} aria-haspopup="true" aria-expanded={pick === m.id} onClick={() => setPick(pick === m.id ? null : m.id)} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); setPick(pick === m.id ? null : m.id) } }}><Linked text={m.text} /></div>
                {pick === m.id && <div className="dmpick" role="group" aria-label={t('dmReact')}>{!!group && canPin && <button type="button" className="dmpinbtn" onClick={() => void doPin(m.text)}>{t('dmPin')}</button>}{!m.mine && !!convo && !!m.from && <button type="button" className="dmpinbtn dmflag" aria-label={t('modMsgAct')} title={t('modMsgAct')} onClick={() => { setPick(null); setModT({ did: m.from, name: group ? (who.get(m.from) ?? name) : name, msg: { convo, id: m.id } }) }}><Icon name="flag" /></button>}{dm!.REACTIONS.map(v => <button key={v} type="button" className={m.reactions.some(r => r.mine && r.value === v) ? 'on' : ''} aria-pressed={m.reactions.some(r => r.mine && r.value === v)} onClick={() => { void react(m, v) }}>{v}</button>)}</div>}
                {!!m.reactions.length && <div className="dmreacts">{m.reactions.map(r => <button key={r.value} type="button" className={r.mine ? 'dmreact mine' : 'dmreact'} aria-pressed={r.mine} aria-label={`${r.value} ${r.count}`} onClick={() => { void react(m, r.value) }}>{r.value}{r.count > 1 && <b>{r.count}</b>}</button>)}</div>}
              </div>)}
            </div>
            {wait ? <p className="cnote warn" role="status">{t('clubChatWait')}</p> : can === false ? <p className="muted small">{t('dmCant')}</p> : <form className="dmform" onSubmit={submit}>
              <input type="text" value={text} maxLength={1000} placeholder={t('dmPlaceholder')} aria-label={t('dmPlaceholder')} onChange={e => setText(e.target.value)} />
              <button type="submit" className="btn primary dmsendbtn" aria-label={t('dmSend')} title={t('dmSend')} disabled={busy || !text.trim()}><svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 3 10.5 13.5" /><path d="M21 3 14.5 21l-4-7.5L3 9.5 21 3Z" /></svg></button>
            </form>}
          </>}
          {err && <p className="muted small" role="alert">{t('dmError')}</p>}
          {off && <p className="muted small" role="alert">{t('err_offensive')}</p>}
          <div className="dmfoot">
            {onProfile ? <button type="button" className="ghost" onClick={onProfile}>{t('dmProfile')}</button> : <span />}
          </div>
          {pchIn && <Suspense fallback={null}><ChallengeSheet did={did} name={name} onClose={() => setPchIn(null)} /></Suspense>}
          {members && group && <ClubMembers convo={group} onClose={() => setMembers(false)} />}
          {modT && <ModerationSheet did={modT.did} name={modT.name} msg={modT.msg} onClose={() => setModT(null)} />}
        </div>
      </div>
    </div></Portal>
  )
}

export function Messages() {
  const { t, me } = useApp()
  const [dm, setDm] = useState<typeof import('./dm.ts') | null>(null)
  const [conn, setConn] = useState(false)
  const [list, setList] = useState<import('./dm.ts').Conv[] | null>(null)
  const [err, setErr] = useState(false)
  const [sel, setSel] = useState<{ did: string; name: string; group?: string } | null>(null)
  useEffect(() => { import('./dm.ts').then(m => { setDm(m); setConn(m.isConnected(me.did)) }).catch(() => setErr(true)) }, [me.did])
  useEffect(() => {
    if (!dm || !conn) return
    let alive = true
    const pull = async () => {
      try {
        const ms = await api<any[]>('matches')
        const l = (await dm.convos(me.did, new Set(ms.map(m => String(m.did))), await clubConvos())).filter(c => !c.group)
        if (alive) { setList(l); setErr(false) }
      } catch { if (alive) { if (!dm.isConnected(me.did)) { setConn(false); setList(null) } else { setErr(true); setList(x => x ?? []) } } }
    }
    void pull()
    const iv = setInterval(() => { if (!document.hidden && !sel) void pull() }, 20000)
    const onRead = (e: Event) => { const id = (e as CustomEvent).detail; setList(l => l && l.map(c => c.id === id ? { ...c, unread: 0 } : c)) }
    addEventListener('mutual-dm-read', onRead)
    return () => { alive = false; clearInterval(iv); removeEventListener('mutual-dm-read', onRead) }
  }, [dm, conn, me.did, sel])
  return (
    <main>
      <div className="mhead"><h1>{t('dmTitle')}</h1>{conn && <button type="button" className="ghost sortbtn" aria-label={t('dmDisconnect')} onClick={() => { void dm?.disconnect(); setConn(false); setList(null) }}>{t('dmDisc')}</button>}</div>
      {!conn && <section className="panel"><p className="muted">{t('dmConnectText')}</p><button type="button" className="primary big" disabled={!dm} onClick={() => { void dm?.startConnect(me.did).catch(() => setErr(true)) }}>{t('dmConnect')}</button></section>}
      {conn && list === null && <p className="muted">{t('loading')}</p>}
      {conn && list?.length === 0 && !err && <p className="muted">{t('dmNone')}</p>}
      {conn && !!list?.length && <ul className="convlist">{list.map(c => <li key={c.id}><button type="button" className={c.unread > 0 ? 'conv unread' : 'conv'} onClick={() => setSel({ did: c.did, name: c.name, group: c.group ? c.id : undefined })}>
        {c.avatar ? <img className="avatar" src={c.avatar} alt="" /> : <span className={c.group ? 'avatar grp' : 'avatar'} aria-hidden="true">{c.group ? <Icon name="clubs" /> : c.name[0]?.toUpperCase()}</span>}
        <span className="convtxt"><strong>{c.name}</strong></span>
        {c.unread > 0 && <i className="cnt" role="img" aria-label={String(c.unread)}>{c.unread > 9 ? '9+' : c.unread}</i>}
      </button></li>)}</ul>}
      {conn && err && <p className="muted small" role="alert">{t('dmError')}</p>}
      {sel && <DmSheet did={sel.did} name={sel.name} group={sel.group} onClose={() => setSel(null)} />}
    </main>
  )
}

const dmPending = new Set<string>()
const dmSync = () => dispatchEvent(new Event('dmsync'))
export function useDmSync() {
  const [n, setN] = useState(dmPending.size)
  useEffect(() => { const f = () => setN(dmPending.size); addEventListener('dmsync', f); return () => removeEventListener('dmsync', f) }, [])
  return n > 0
}

export function Reveal({ did, compact, hobbies, common, rel, extra, mood, dm, clubs, tags }: { did: string; compact?: boolean; tags?: ReactNode; dm?: boolean; extra?: ReactNode; rel?: Rel | null; hobbies?: string[]; common?: string[]; mood?: string | null; clubs?: { id: string; name: string }[] }) {
  const { t } = useApp()
  const [clubSheet, setClubSheet] = useState(false)
  const [moodPlay, setMoodPlay] = useState(false)
  const [p, setP] = useState<any>(undefined)
  const [open, setOpen] = useState(false)
  const [hob, setHob] = useState(false)
  const [dmOpen, setDmOpen] = useState(false)
  const { me } = useApp()
  const [mine, setMine] = useState<Awaited<ReturnType<typeof myChat>>>(null)
  useEffect(() => { publicProfile(did).then(setP) }, [did])
  useEffect(() => { if (dm) myChat(me.did).then(setMine) }, [dm, me.did])
  const envelope = !!dm && !!p && canMessage(p.chat, mine, rel ?? null)
  const checking = !!dm && (p === undefined || mine === null || rel === null || rel === undefined)
  useEffect(() => { if (!dm) return; let tm: ReturnType<typeof setTimeout> | undefined; if (checking) { dmPending.add(did); tm = setTimeout(() => { dmPending.delete(did); dmSync() }, 10000) } else dmPending.delete(did); dmSync(); return () => { clearTimeout(tm); dmPending.delete(did); dmSync() } }, [dm, checking, did])
  return (
    <div className={(compact ? 'reveal compact' : 'reveal') + (!compact && isMood(mood) ? ' hasmood' : '')}>
      <button type="button" className="picbtn" disabled={p === undefined} aria-label={`${t('seeProfile')} ${p?.name || ''}`.trim()} onClick={() => setOpen(true)}>
        {p?.avatar ? <img className="avatar" src={p.avatar} alt="" /> : <span className="avatar" aria-hidden="true">{(p?.name || '?')[0]?.toUpperCase()}</span>}
      </button>
      <div className="who">
        <div className="nameline"><h3>{p === undefined ? t('loading') : p?.name || did}</h3><RelTag rel={rel ?? null} />{tags}</div>
        {p === null ? <p className="muted small">{t('unresolved')}</p> : p && <div className="hline"><p className="muted">@{p.handle}</p></div>}
        {!compact && !!p && <p className="muted small">{t('seeProfileHint')}</p>}
      </div>
      {open && <ProfileSheet card={{ did, profile: p || undefined, mood }} onClose={() => setOpen(false)} />}
      {dmOpen && <DmSheet did={did} name={p?.name || did} onProfile={() => { setDmOpen(false); setOpen(true) }} onClose={() => setDmOpen(false)} />}
      {hob && !!hobbies && <HobbySheet card={{ did, profile: p || undefined, hobbies, common: common ?? [] }} onClose={() => setHob(false)} />}
      {!compact && isMood(mood) && <button type="button" className={moodPlay ? 'mood moodtap corner playing' : 'mood moodtap corner'} title={t(`mood_${mood}` as Key)} aria-label={t(`mood_${mood}` as Key)} onClick={() => { playMood(mood); setMoodPlay(false); requestAnimationFrame(() => setMoodPlay(true)) }} onAnimationEnd={e => { if (e.animationName === 'moodplay') setMoodPlay(false) }}><MoodArt id={mood} /><span className="sr">{t(`mood_${mood}` as Key)}</span></button>}
      <div className="openrow"><a className="btn bskybtn" aria-label={t('openBlueskyLabel')} href={`https://bsky.app/profile/${did}`} target="_blank" rel="noopener noreferrer"><BskyMark /></a>{!!dm && <button type="button" className={envelope ? 'btn dmbtn' : 'btn dmbtn off'} data-dm={envelope ? 'on' : 'off'} aria-haspopup="dialog" aria-disabled={!envelope} aria-label={envelope ? `${t('dmLabel')}: ${p?.name ?? ''}` : t('dmCant')} title={envelope ? t('dmLabel') : t('dmCant')} onClick={() => envelope && setDmOpen(true)}><svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4.5 7.5 7.5 6 7.5-6" /></svg></button>}{extra}</div>
      {!compact && (!!hobbies || !!clubs?.length) && <div className="hobrow">{!!hobbies && <button type="button" className="hobbtn light" aria-haspopup="dialog" aria-label={`${hobbySummary({ hobbies, common: common ?? [] }, t)}. ${t('seeHobbies')}`} onClick={() => setHob(true)}><span>{hobbies.length ? hobbySummary({ hobbies, common: common ?? [] }, t) : t('noHobbies')}</span><Icon name="chevron" /></button>}{!!clubs?.length && <button type="button" className="hobbtn light clubbtn" aria-haspopup="dialog" aria-label={`${t(clubs!.length === 1 ? 'clubsOne' : 'clubsMany', { n: clubs!.length })}. ${t('clubsCardTitle')}`} onClick={() => setClubSheet(true)}><Icon name="clubs" /><span aria-hidden="true">{clubs!.length}</span></button>}</div>}
      {clubSheet && !!clubs?.length && <ClubsSheet name={p?.name || ''} avatar={p?.avatar} clubs={clubs} onClose={() => setClubSheet(false)} />}
    </div>
  )
}

function Safety({ onDone }: { onDone: () => void }) {
  const { t } = useApp()
  return (
    <div className="sheet-body">
      <h2 id="sheet-title">{t('safetyTitle')}</h2>
      <ul className="facts">{(['safety1', 'safety2', 'safety3'] as Key[]).map(k => <li key={k}>{t(k)}</li>)}</ul>
      <button className="primary big" onClick={() => { storage.set('safetyAck', '1'); onDone() }}>{t('understood')}</button>
    </div>
  )
}

export function MatchOverlay({ did, onClose }: { did: string; onClose: () => void }) {
  const { t } = useApp()
  useEffect(() => { playSound('mutual') }, [])
  const [step, setStep] = useState<'cele' | 'safety' | 'reveal'>('cele')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button,a')?.focus(); const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [step])
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="sheet-title" ref={ref}>
      <div className="sheet">
        {step === 'cele' && <div className="sheet-body celebrate">
          <div className="merge" aria-hidden="true"><i /><i /></div>
          <div className="confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <b key={i} style={{ ['--i' as any]: i }} />)}</div>
          <h2 id="sheet-title">{t('matchTitle')}</h2>
          <p>{t('matchText')}</p>
          <button className="primary big" onClick={() => setStep(storage.get('safetyAck') ? 'reveal' : 'safety')}>{t('seeWho')}</button>
          <button className="ghost" onClick={onClose}>{t('later')}</button>
        </div>}
        {step === 'safety' && <Safety onDone={() => setStep('reveal')} />}
        {step === 'reveal' && <div className="sheet-body"><h2 id="sheet-title">{t('matchTitle')}</h2><Reveal did={did} /><p className="muted small">{t('dmNote')}</p><button className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>}
      </div>
    </div></Portal>
  )
}

const postDate = (iso: string, locale: Locale) => { const ms = Date.parse(iso); return Number.isFinite(ms) ? new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Madrid', day: 'numeric', month: 'short', year: 'numeric' }).format(ms) : '' }

const Portal = ({ children }: { children: ReactNode }) => createPortal(children, document.body)

function InviteToClub({ did, onClose }: { did: string; onClose: () => void }) {
  const { t } = useApp()
  const [list, setList] = useState<{ id: string; name: string }[] | null>(null)
  const [sent, setSent] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  useEffect(() => { api<any>('clubs').then(x => setList((x.clubs as any[]).filter(c => c.status === 'active').map(c => ({ id: c.id, name: c.name })))).catch(() => setList([])) }, [])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const go = async (id: string) => { if (busy) return; setBusy(true); setErr(false); try { await api(`clubs/${id}/invite-to`, 'POST', { did }); setSent(x => [...x, id]) } catch { setErr(true) } setBusy(false) }
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="itc-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet">
        <div className="sheet-body">
          <div className="chead"><h2 id="itc-title">{t('clubInviteTo')}</h2><button type="button" className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>
          {list === null && <p className="muted" role="status">{t('loading')}</p>}
          {list && !list.length && <p className="muted">{t('clubInviteToNone')}</p>}
          {list?.map(c => <div key={c.id} className="creq"><span><b>{c.name}</b></span><button type="button" className={sent.includes(c.id) ? 'ghost' : 'primary'} disabled={busy || sent.includes(c.id)} onClick={() => go(c.id)}>{sent.includes(c.id) ? t('clubInvited') : t('clubInvite')}</button></div>)}
          {err && <p className="error notice" role="alert">{t('clubErr')}</p>}
        </div>
      </div>
    </div></Portal>
  )
}

export function ProfileSheet({ card, onClose }: { card: any; onClose: () => void }) {
  const { t, locale, me } = useApp()
  const [psMood, setPsMood] = useState(false)
  const [res, setRes] = useState<PostsResult | null>(null)
  const [tries, setTries] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const did = String(card.did)
  const [pchList, setPchList] = useState<string[] | null>(null)
  const [pchOpen, setPchOpen] = useState(false)
  useEffect(() => { let ok = true; api<any[]>('matches').then(ms => { if (ok) setPchList(ms.map(x => String(x.did))) }).catch(() => {}); return () => { ok = false } }, [])
  const pchOk = !!pchList && pchList.includes(did) && did !== me.did
  useEffect(() => {
    const ac = new AbortController()
    setRes(null)
    fetchPosts(did, ac.signal).then(r => { if (!ac.signal.aborted) setRes(r) })
    return () => ac.abort()
  }, [did, tries])
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button')?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    addEventListener('keydown', k, true)
    return () => { removeEventListener('keydown', k, true); prev?.focus?.() }
  }, [])
  const name = card.profile?.name || t('someone')
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="psheet-title" ref={ref} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet psheet">
        {isMood(card.mood) && <button type="button" className={psMood ? 'psmood playing' : 'psmood'} aria-label={t(`mood_${card.mood}` as Key)} title={t(`mood_${card.mood}` as Key)} onClick={() => { playMood(card.mood); setPsMood(false); requestAnimationFrame(() => setPsMood(true)) }} onAnimationEnd={() => setPsMood(false)}><MoodArt id={card.mood} /></button>}
        <div className="sheet-body">
          <div className="phead">
            {card.profile?.avatar ? <img className="avatar" src={card.profile.avatar} alt="" /> : <span className="avatar" aria-hidden="true">{String(name)[0]?.toUpperCase()}</span>}
            <div className="who">
              <div className="nameline"><h2 id="psheet-title">{name}</h2></div>
              {!!card.profile?.handle && <p className="muted">@{card.profile.handle}</p>}
            </div>
            <button className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>
          </div>
          <p className="muted small">{t('profilePublic')}</p>
          <div className="openrow">
            <a className="btn bskybtn" aria-label={t('openBlueskyLabel')} href={`https://bsky.app/profile/${did}`} target="_blank" rel="noopener noreferrer"><BskyMark /></a>
            {pchOk && <button type="button" className="btn mubtn2" onClick={() => { storage.set('focusMatch', did); onClose(); location.hash = '#/matches' }}>{t('openInMutual')}</button>}
            {pchOk && <button type="button" className="btn pchbtn" aria-haspopup="dialog" onClick={() => setPchOpen(true)}>{t('chTitle')}</button>}
          </div>
          {pchOpen && <Suspense fallback={null}><ChallengeSheet did={did} name={card.profile?.name} onClose={() => setPchOpen(false)} /></Suspense>}
          <h3 className="ptitle">{t('profilePosts')}</h3>
          {res === null && <p className="muted" role="status">{t('loading')}…</p>}
          {res?.status === 'closed' && <p role="status">{t('profileClosed')}</p>}
          {res?.status === 'error' && <div role="status"><p>{t('profileError')}</p><button className="ghost" onClick={() => setTries(n => n + 1)}>{t('profileRetry')}</button></div>}
          {res?.status === 'ok' && (res.posts.length === 0 ? <p className="muted" role="status">{t('profileEmpty')}</p> : (
            <ol className="posts">{res.posts.map(p => (
              <li key={p.rkey} className="post">
                <time className="muted small" dateTime={p.at}>{postDate(p.at, locale)}</time>
                {p.sensitive ? <p className="muted">{t('postSensitive')}</p> : <>
                  {!!p.text && <p className="ptext">{p.text}</p>}
                  {!!p.images.length && <div className="pimgs">{p.images.map((i, k) => <img key={k} src={i.thumb} alt={i.alt} loading="lazy" referrerPolicy="no-referrer" />)}</div>}
                  {!p.images.length && p.imageCount > 0 && <p className="muted small">{t('postImages')}</p>}
                  {p.extra === 'video' && <p className="muted small">{t('postVideo')}</p>}
                  {p.extra === 'link' && <p className="muted small">{t('postLink')}{p.linkTitle ? `: ${p.linkTitle}` : ''}</p>}
                  {p.extra === 'quote' && <p className="muted small">{t('postQuote')}</p>}
                </>}
                <a className="small" href={`https://bsky.app/profile/${card.profile?.handle || did}/post/${p.rkey}`} target="_blank" rel="noopener noreferrer">{t('viewPost')}</a>
              </li>
            ))}</ol>
          ))}
        </div>
      </div>
    </div></Portal>
  )
}

const hobbySummary = (card: any, t: (k: any) => string) =>
  `${card.hobbies.length} ${t(card.hobbies.length === 1 ? 'hobbyOne' : 'hobbyMany')} · ${card.common.length ? `${card.common.length} ${t('inCommon')}` : t('noneShared')}`

function ClubsSheet({ name, avatar, clubs, onClose }: { name: string; avatar?: string; clubs: { id: string; name: string }[]; onClose: () => void }) {
  const { t, locale } = useApp()
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true) }, [onClose])
  const list = [...clubs].sort((a, b) => a.name.localeCompare(b.name, locale))
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="csheet-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet psheet">
        <div className="sheet-body">
          <div className="phead">
            {avatar ? <img className="avatar" src={avatar} alt="" /> : <span className="avatar" aria-hidden="true">{(name || '?')[0]?.toUpperCase()}</span>}
            <div className="who"><h2 id="csheet-title">{t('clubsCardTitle')}</h2><p className="muted">{name || t('someone')}</p></div>
            <button className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>
          </div>
          <ul className="hobchips">{list.map(c => <li key={c.id}>{c.name}</li>)}</ul>
        </div>
      </div>
    </div></Portal>
  )
}

export function HobbySheet({ card, onClose }: { card: any; onClose: () => void }) {
  const { t, locale } = useApp()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button')?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    addEventListener('keydown', k, true)
    return () => { removeEventListener('keydown', k, true); prev?.focus?.() }
  }, [])
  const name = card.profile?.name || t('someone')
  const list = [...card.hobbies as string[]].sort((a, b) => +card.common.includes(b) - +card.common.includes(a) || hobbyName(a, locale).localeCompare(hobbyName(b, locale), locale))
  return (
    <Portal><div className="overlay" role="dialog" aria-modal="true" aria-labelledby="hsheet-title" ref={ref} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet psheet">
        <div className="sheet-body">
          <div className="phead">
            {card.profile?.avatar ? <img className="avatar" src={card.profile.avatar} alt="" /> : <span className="avatar" aria-hidden="true">{String(name)[0]?.toUpperCase()}</span>}
            <div className="who">
              <h2 id="hsheet-title">{t('hobbiesCardTitle')}</h2>
              <p className="muted">{name}</p>
            </div>
            <button className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>
          </div>
          <p className="muted small">{hobbySummary(card, t)}</p>
          <ul className="hobchips">{list.map(h => { const sh = card.common.includes(h); return <li key={h} className={sh ? 'shared' : ''}>{sh && <Icon name="check" />}{hobbyName(h, locale)}{sh && <span className="sr"> ({t('inCommon')})</span>}</li> })}</ul>
          {!!card.langs?.length && <><h3 className="small">{t('langsCard')}</h3><ul className="hobchips">{(card.langs as string[]).map(l => { const sh = card.langCommon?.includes(l); return <li key={l} className={sh ? 'shared' : ''}>{sh && <Icon name="check" />}{displayName(l, 'language', locale)}{sh && <span className="sr"> ({t('inCommon')})</span>}</li> })}</ul></>}
        </div>
      </div>
    </div></Portal>
  )
}

const GRADS = 6
const hashIdx = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % GRADS

type Fling = { current: ((d: 'left' | 'right') => void) | null }

function Card({ card, top, onDecide, fling, onProfile, onHobbies, onBlock }: { card: any; top: boolean; onDecide: (d: 'left' | 'right') => void; fling: Fling; onProfile: (c: any) => void; onHobbies: (c: any) => void; onBlock: (c: any) => void }) {
  const { t, locale, me } = useApp()
  const ref = useRef<HTMLElement>(null)
  const st = useRef({ id: -1, x0: 0, y0: 0, done: false, pic: false, hob: false, mv: false })
  const g = hashIdx(card.cid)
  const set = (dx: number, dy: number, anim: boolean) => {
    const el = ref.current!
    el.style.transition = anim ? 'transform .25s ease-out' : 'none'
    el.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${dx / 18}deg)`
    el.style.setProperty('--r', String(Math.max(0, Math.min(1, dx / 110))))
    el.style.setProperty('--l', String(Math.max(0, Math.min(1, -dx / 110))))
  }
  const decide = (d: 'left' | 'right') => {
    if (st.current.done) return
    st.current.done = true
    const el = ref.current!
    if (reducedMotion()) return onDecide(d)
    const dx = (d === 'right' ? 1 : -1) * (innerWidth + 200)
    el.style.transition = 'transform .28s ease-in, opacity .28s'
    el.style.transform = `translate3d(${dx}px,-30px,0) rotate(${dx / 18}deg)`
    el.style.opacity = '0'
    setTimeout(() => onDecide(d), 240)
  }
  useEffect(() => { if (top) fling.current = decide; return () => { if (fling.current === decide) fling.current = null } })
  const reset = () => { st.current.id = -1; set(0, 0, !reducedMotion()) }
  return (
    <article
      ref={ref} className={`card g${g}${top ? ' top' : ''}`} aria-hidden={!top}
      onPointerDown={e => { if (!top || st.current.id !== -1 || st.current.done || (e.pointerType === 'mouse' && e.button !== 0)) return; st.current.id = e.pointerId; st.current.x0 = e.clientX; st.current.y0 = e.clientY; st.current.pic = !!(e.target as HTMLElement).closest('.picbtn'); st.current.hob = !!(e.target as HTMLElement).closest('.hobbtn'); st.current.mv = false; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={e => { if (e.pointerId !== st.current.id) return; if (Math.hypot(e.clientX - st.current.x0, e.clientY - st.current.y0) >= 10) st.current.mv = true; set(e.clientX - st.current.x0, (e.clientY - st.current.y0) / 6, false) }}
      onPointerUp={e => { if (e.pointerId !== st.current.id) return; const dx = e.clientX - st.current.x0; const dy = e.clientY - st.current.y0; st.current.id = -1; if (st.current.pic && !st.current.mv) { st.current.pic = false; st.current.hob = false; set(0, 0, false); onProfile(card); return } if (st.current.hob && !st.current.mv) { st.current.pic = false; st.current.hob = false; set(0, 0, false); onHobbies(card); return } st.current.pic = false; st.current.hob = false; if (Math.abs(dx) > 90) decide(dx > 0 ? 'right' : 'left'); else set(0, 0, !reducedMotion()) }}
      onPointerCancel={e => { if (e.pointerId === st.current.id) reset() }}
      onLostPointerCapture={e => { if (e.pointerId === st.current.id) reset() }}
    >
      <div className="art" aria-hidden="true"><i className="s1" /><i className="s2" /><i className="s3" /></div>
      <div className="modebar">
        {card.presencial && <span className="mchip"><Icon name="person" />{t('presencial')}</span>}
        {card.virtual && <span className="mchip"><Icon name="globe" />{t('virtual')}</span>}
      </div>
      {top && <button type="button" className="cardblock" aria-label={t('blockCard')} title={t('blockCard')} onPointerDown={e => e.stopPropagation()} onClick={() => onBlock(card)}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></svg></button>}
      <div className="stamp like" aria-hidden="true">{t('like')}</div>
      <div className="stamp pass" aria-hidden="true">{t('pass')}</div>
      <div className="body">
        <div className="cwho">
          <button type="button" className="picbtn" tabIndex={top ? 0 : -1} aria-label={`${t('seeProfile')} ${card.profile?.name || ''}`.trim()} onClick={e => { if (e.detail === 0) onProfile(card) }}>{card.profile?.avatar ? <img className="pic" src={card.profile.avatar} alt="" draggable={false} /> : <span className="pic ph" aria-hidden="true">{(card.profile?.name || '?')[0]?.toUpperCase()}</span>}</button>
          <div className="wtxt">
            <div className="nameline"><h2 className="wname">{card.profile?.name || t('someone')}</h2><RelTag rel={relFor(me.did, card.did)} /></div>
            {!!card.profile?.handle && <div className="hline"><p className="whandle">@{card.profile.handle}</p></div>}
            <p className="pichint" aria-hidden="true">{t('seeProfileHint')}</p>
          </div>
        </div>
        {!!card.profile?.bio && <p className="wbio">{card.profile.bio}</p>}
        {card.hobbies.length
          ? <button type="button" className="hobbtn" tabIndex={top ? 0 : -1} aria-haspopup="dialog" aria-label={`${hobbySummary(card, t)}. ${t('seeHobbies')}`} onClick={e => { if (e.detail === 0) onHobbies(card) }}><span>{hobbySummary(card, t)}</span><Icon name="chevron" /></button>
          : <p className="muted common">{t('noHobbies')}</p>}
      </div>
    </article>
  )
}

function MoodStrip() {
  const { t } = useApp()
  const [list, setList] = useState<any[]>([])
  const [names, setNames] = useState<Record<string, { name: string; avatar?: string }>>({})
  useEffect(() => {
    let ok = true
    api<any[]>('matches').then(async l => {
      const w = l.filter(m => isMood(m.mood)).sort((a, b) => (b.moodAt || 0) - (a.moodAt || 0))
      if (!ok) return
      setList(w)
      const got = await profilesFor(w.map(m => m.did))
      if (!ok) return
      const o: Record<string, { name: string; avatar?: string }> = {}
      for (const m of w) { const p: any = got.get(m.did); o[m.did] = { name: p?.name || p?.handle || '', avatar: p?.avatar } }
      setNames(o)
    }).catch(() => {})
    return () => { ok = false }
  }, [])
  return (
    <>
    {!!list.length && <div className="moodstrip" role="list" aria-label={t('moodStrip')}>
      {list.map(m => {
        const n = names[m.did]
        return (
          <button type="button" role="listitem" key={m.did} className="stripitem" aria-label={`${n?.name || ''}: ${t(`mood_${m.mood}` as Key)}`.replace(/^: /, '')} onClick={() => { storage.set('focusMatch', m.did); location.hash = '#/matches' }}>
            {n?.avatar ? <img className="stripava" src={n.avatar} alt="" loading="lazy" /> : <span className="stripava ph" aria-hidden="true">{(n?.name || '?')[0]?.toUpperCase()}</span>}
            <span className="stripmood" aria-hidden="true"><MoodArt id={m.mood} /></span>
          </button>
        )
      })}
    </div>}
    </>
  )
}

const Game2048 = lazy(() => import('./game2048.tsx'))
const Parchis = lazy(() => import('./parchis.tsx'))
const Topo = lazy(() => import('./topo.tsx'))
const PchInvite = lazy(() => import('./pchonline.tsx').then(m => ({ default: m.PchInvite })))
const ChallengeSheet = lazy(() => import('./tponline.tsx').then(m => ({ default: m.ChallengeSheet })))
function Games() {
  const { t } = useApp()
  const [tab, setTab] = useState<'tapiz' | 'parchis' | 'topo'>(() => { const v = storage.get('gameTab'); return v === 'parchis' || v === 'topo' ? v : 'tapiz' })
  const box = useRef<HTMLDivElement>(null)
  const [online, setOnline] = useState<{ live: number; turn: number } | null>(null)
  const [live, setLive] = useState<{ k: 'pch' | 'tp'; id: string; text: string; sub: string; turn: boolean }[]>([])
  useEffect(() => {
    let ok = true
    Promise.all([api<any[]>('parchis').catch(() => []), api<any[]>('topo').catch(() => [])]).then(async ([a, b]) => {
      const l = [...a, ...b]
      const dids = [...new Set<string>([...b.map(x => String(x.rival)), ...a.flatMap(x => (x.seats ?? []).map((q: any) => q?.did).filter(Boolean))])]
      const got = dids.length ? await profilesFor(dids).catch(() => new Map<string, any>()) : new Map<string, any>()
      if (!ok) return
      const nm = (d: string) => { const p: any = got.get(d); return p?.name || (p?.handle ? '@' + p.handle : '') || t('someone') }
      const rows: { k: 'pch' | 'tp'; id: string; text: string; sub: string; turn: boolean }[] = []
      for (const g of b) if (g.status !== 'over') rows.push({ k: 'tp', id: g.id, turn: !!g.myTurn, text: t('tpTitle'), sub: g.status === 'invite' ? (g.invited ? t('tpInvited', { name: nm(g.rival) }) : t('pendWait', { name: nm(g.rival) })) : g.myTurn ? t('pchYourTurn') : t('tpWait', { name: nm(g.rival) }) })
      for (const g of a) if (g.status !== 'over') rows.push({ k: 'pch', id: g.id, turn: g.status === 'play' && !!g.myTurn, text: t('pchTitle'), sub: g.status === 'invite' ? (g.mine === 'invited' ? t('pchSeatInvited') : t('pendWaitPch')) : g.myTurn ? t('pchYourTurn') : t('pchOngoing') })
      rows.sort((x, y) => +y.turn - +x.turn)
      setLive(rows.slice(0, 6))
      setOnline({ live: l.filter(g => g.status !== 'over').length, turn: l.filter(g => g.status === 'play' && g.myTurn).length })
    })
    return () => { ok = false }
  }, [])
  const pick = (v: 'tapiz' | 'parchis' | 'topo') => { setTab(v); storage.set('gameTab', v); setTimeout(() => { const b = box.current; if (b && iosShell()) { b.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' }); return } if (b) scrollTo({ top: b.getBoundingClientRect().top + scrollY - 8, behavior: reducedMotion() ? 'auto' : 'smooth' }) }, 80) }
  return <>
    <div ref={box} className="g-bar">
      <div className="g-tabs" role="tablist" aria-label={t('gamesLabel')}>
        <button type="button" role="tab" aria-selected={tab === 'tapiz'} onClick={() => pick('tapiz')}>{t('gameTitle')}</button>
        <button type="button" role="tab" aria-selected={tab === 'parchis'} onClick={() => pick('parchis')}>{t('pchTitle')}</button>
        <button type="button" role="tab" aria-selected={tab === 'topo'} onClick={() => pick('topo')}>{t('tpTitle')}</button>
      </div>
      <a className="g-online" href="#/parchis" aria-label={online?.turn ? `${t('pchOnlineBtn')}, ${t('pchOnlineTurn', { n: online.turn })}` : t('pchOnlineBtn')}><Icon name="clubs" /><span>{t('tabMatches')}</span>{!!online?.turn && <b aria-hidden="true">{online.turn}</b>}</a>
    </div>
    {!!live.length && <section className="g-live" aria-label={t('pendTitle')}><h2>{t('pendTitle')}</h2><ul>{live.map(x => <li key={x.k + x.id}><a href={(x.k === 'tp' ? '#/topo/' : '#/parchis/') + x.id} className={x.turn ? 'on' : ''}><b>{x.text}</b><span>{x.sub}</span></a></li>)}</ul></section>}
    <Suspense fallback={<p className="muted" role="status">{t('loading')}</p>}>{tab === 'tapiz' ? <Game2048 key="t" /> : tab === 'parchis' ? <Parchis key="p" /> : <Topo key="q" />}</Suspense>
  </>
}

export function Deck({ onMatch }: { onMatch: (did: string) => void }) {
  const { t, say, me, reload, config } = useApp()
  const [cards, setCards] = useState<any[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'empty' | 'limit' | 'offline' | 'failed'>('loading')
  const [gamesOpen, setGamesOpen] = useState(false)
  const ios = iosShell()
  useEffect(() => { if (!ios) return; const h = document.documentElement; h.classList.add('home'); return () => h.classList.remove('home') }, [])
  const busyRef = useRef(false)
  const fling = useRef<Fling['current']>(null) as Fling
  const ym = madridYm()
  const discards = useRef<Set<string>>(new Set())
  const [pushAsk, setPushAsk] = useState(() => !storage.get('pushAsked'))
  const [nearOnly, setNearOnly] = useState(() => storage.get('nearOnly') === '1')
  const [prof, setProf] = useState<any>(null)
  const [hob, setHob] = useState<any>(null)
  useEffect(() => {
    try { const d = JSON.parse(storage.get('discards') ?? 'null'); if (d?.ym === ym && Array.isArray(d.ids)) discards.current = new Set(d.ids) } catch {}
  }, [])
  const saveDiscards = () => storage.set('discards', JSON.stringify({ ym, ids: [...discards.current] }))

  const load = async (near = nearOnly) => {
    if (busyRef.current) return
    busyRef.current = true
    setCards([]); setState('loading')
    try {
      const graph = await loadGraph(me.did)
      const r = await api<any>('deck', 'POST', { dids: graph.dids, nf: graph.nf, second: graph.second, ...(near ? { near: true } : {}) })
      const got = r.cards.filter((c: any) => !discards.current.has(c.cid))
      const first = await profilesFor(got.slice(0, 25).map((c: any) => c.did))
      setCards(got.map((c: any) => ({ ...c, profile: first.get(c.did) }))); setState(got.length ? 'ready' : 'empty')
      if (got.length) playSound('deck')
      if (got.length > 25) profilesFor(got.slice(25).map((c: any) => c.did)).then(rest => setCards(cur => cur.map(c => c.profile || !rest.has(c.did) ? c : { ...c, profile: rest.get(c.did) })))
    } catch (e) {
      if (e instanceof ApiError && e.code === 'offline') setState('offline')
      else if (e instanceof ApiError && e.code === 'graph_unavailable') setState('failed')
      else { say(e); setState('failed') }
    } finally { busyRef.current = false }
  }
  useEffect(() => { load() }, [])

  const blockCard = (c: any) => {
    if (!confirm(t('blockCardConfirm'))) return
    setCards(cur => cur.filter(x => x.cid !== c.cid)); if (cards.length <= 1) setState('empty')
    discards.current.add(c.cid); saveDiscards(); api('block', 'POST', { cid: c.cid }).catch(say)
  }

  const decide = async (d: 'left' | 'right') => {
    const c = cards[0]
    if (!c) return
    setCards(cur => cur.slice(1))
    if (cards.length <= 1) setState('empty')
    if (d === 'left') { discards.current.add(c.cid); saveDiscards(); return }
    try {
      const r = await api<any>('swipe', 'POST', { cid: c.cid })
      if (r.match) onMatch(r.did)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'daily_limit') { setCards([]); setState('limit') } else say(e)
    }
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,textarea,select,[role=dialog]')) return; if (e.key === 'ArrowRight') fling.current?.('right'); if (e.key === 'ArrowLeft') fling.current?.('left') }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  const view = useMemo(() => cards.slice(0, 2), [cards])
  const idle = state === 'empty' && !cards.length
  const showGames = idle || gamesOpen
  const gv = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!ios || !showGames) return
    const fit = () => { const el = gv.current; if (!el) return; const tb = document.querySelector('nav.tabs')?.getBoundingClientRect(); const bottom = tb && tb.top > 0 ? tb.top : innerHeight; const h = Math.max(240, Math.floor(bottom - el.getBoundingClientRect().top - 6)); el.style.height = h + 'px'; el.style.setProperty('--gh', h + 'px') }
    fit(); addEventListener('resize', fit); const id = setTimeout(fit, 250)
    return () => { removeEventListener('resize', fit); clearTimeout(id) }
  }, [ios, showGames])
  const deckRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const deck = deckRef.current
    if (!deck) return
    let raf = 0
    const fit = () => {
      raf = 0
      const stack = deck.querySelector<HTMLElement>('.stack')
      const tabs = document.querySelector<HTMLElement>('.tabs')
      if (!stack) return
      const vv = window.visualViewport
      const vh = vv ? vv.height : window.innerHeight
      const floor = tabs ? tabs.getBoundingClientRect().top : vh
      const bottom = Math.min(floor, vh)
      const top = stack.getBoundingClientRect().top + window.scrollY
      const row = getComputedStyle(deck).flexDirection === 'row'
      const bar = deck.querySelector<HTMLElement>('.actions-bar')
      const help = deck.querySelector<HTMLElement>('.help')
      const gap = row ? 0 : 14
      const compute = () => bottom - top - 10 - (row || !bar ? 0 : bar.offsetHeight + gap) - (!row && help && help.offsetParent ? help.offsetHeight + gap : 0)
      deck.removeAttribute('data-tight')
      let h = compute()
      if (h < 400 && help) { deck.setAttribute('data-tight', ''); h = compute() }
      if (h < 220) deck.setAttribute('data-over', ''); else deck.removeAttribute('data-over')
      h = Math.round(Math.max(260, Math.min(640, h)))
      if (deck.style.getPropertyValue('--stackH') !== h + 'px') deck.style.setProperty('--stackH', h + 'px')
    }
    const queue = () => { if (!raf) raf = requestAnimationFrame(fit) }
    fit()
    const ro = new ResizeObserver(queue)
    ro.observe(document.body)
    ro.observe(deck)
    addEventListener('resize', queue)
    addEventListener('orientationchange', queue)
    window.visualViewport?.addEventListener('resize', queue)
    document.fonts?.ready.then(queue).catch(() => {})
    return () => { if (raf) cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('resize', queue); removeEventListener('orientationchange', queue); window.visualViewport?.removeEventListener('resize', queue) }
  }, [cards.length, state, pushAsk, !!prof, !!hob])
  return (
    <section className="deck" ref={deckRef} aria-label={t('tabDeck')}>
      {prof && <ProfileSheet card={prof} onClose={() => setProf(null)} />}
      {hob && <HobbySheet card={hob} onClose={() => setHob(null)} />}
      {pushAsk && !me.profile.push && pushSupported(config) && <div className="pushask"><span>{t('pushAsk')}</span><button className="primary" onClick={async () => { storage.set('pushAsked', '1'); setPushAsk(false); try { await enablePush(config.vapid, config.apns); await reload() } catch (e) { say(e) } }}>{t('pushOn')}</button><button className="ghost" onClick={() => { storage.set('pushAsked', '1'); setPushAsk(false) }}>{t('later')}</button></div>}
      {!me.profile.hobbies.length && <a className="btn ghost addhob" href="#/settings">{t('addHobbies')}</a>}
      <div className="deckbar">
        <NearToggle on={nearOnly} disabled={state === 'loading'} onChange={v => { setNearOnly(v); storage.set('nearOnly', v ? '1' : '0'); load(v) }} />
        <button type="button" className="restorebtn deckbtn" aria-label={t('deckRefresh')} title={t('deckRefresh')} disabled={state === 'loading'} onClick={() => load()}><Icon name="renew" /><span>{t('tabDeck')}</span></button>
        <button type="button" className="restorebtn" aria-label={t('restoreCards')} title={t('restoreCards')} disabled={state === 'loading'} onClick={() => { discards.current = new Set(); saveDiscards(); load() }}><Icon name="back" /><span>{t('restoreShort')}</span></button>
        <button type="button" className="stripgames" aria-pressed={showGames} onClick={() => { if (!idle) setGamesOpen(o => !o) }}>{t('gamesBtn')}</button>
      </div>
      <MoodStrip />
      {showGames && <div ref={gv} className={ios ? 'gamesview' : undefined}><Games /></div>}
      {!showGames && <div className="stack">
        {view.slice().reverse().map(c => <Card key={c.cid} card={c} top={c === view[0]} onDecide={decide} fling={fling} onProfile={setProf} onHobbies={setHob} onBlock={blockCard} />)}
        {state === 'loading' && !cards.length && <div className="empty"><Shuffle /><p>{t('loading')}</p></div>}
        {state === 'limit' && <div className="empty"><h2>{t('dailyLimit')}</h2></div>}
        {state === 'offline' && <div className="empty"><h2>{t('offline')}</h2><button onClick={() => load()}>{t('deckRefresh')}</button></div>}
        {state === 'failed' && <div className="empty"><h2>{t('err_graph_unavailable')}</h2><button onClick={() => load()}>{t('deckRefresh')}</button></div>}
      </div>}
      {!showGames && !!cards.length && <div className="actions-bar">
        <button className="act pass" disabled={!cards.length} onClick={() => fling.current?.('left')}><span className="round"><Icon name="x" /></span>{t('pass')}</button>
        <button className="act like" disabled={!cards.length} onClick={() => fling.current?.('right')}><span className="round big"><Icon name="heart" filled /></span>{t('like')}</button>
      </div>}
      {!showGames && !!cards.length && <p className="muted small help">{t('swipeHelp')}</p>}
    </section>
  )
}

export function Matches({ reloadKey }: { reloadKey: number }) {
  const { t, locale, say } = useApp()
  const rel = useRel()
  const [list, setList] = useState<any[] | null>(null)
  const [busy, act] = useAction()
  const [rep, setRep] = useState<{ did: string; reason: string; detail: string } | null>(null)
  const [ed, setEd] = useState<{ did: string; sel: string[] } | null>(null)
  const [invClub, setInvClub] = useState<string | null>(null)
  const [invPch, setInvPch] = useState<string | null>(null)
  const { locale: lc } = useApp()
  const [done, setDone] = useState('')
  const load = () => api<any[]>('matches').then(l => { setList(l); storage.set('matchesSeen', String(Date.now())) }).catch(say)
  useEffect(() => { load() }, [reloadKey])
  const [order, setOrder] = useState<string[]>(() => { try { const v = JSON.parse(storage.get('matchOrder') ?? '[]'); return Array.isArray(v) ? v.filter((x: unknown) => typeof x === 'string') : [] } catch { return [] } })
  const [sorting, setSorting] = useState(false)
  const rowsRef = useRef<HTMLUListElement>(null)
  const drag = useRef<{ did: string; y0: number; mids: number[]; from: number } | null>(null)
  const [dnd, setDnd] = useState<{ did: string; dy: number; to: number } | null>(null)
  const shown = useMemo(() => {
    if (!list) return null
    const pos = new Map(order.map((d, i) => [d, i]))
    return [...list.filter(m => !pos.has(m.did)), ...list.filter(m => pos.has(m.did)).sort((a, b) => pos.get(a.did)! - pos.get(b.did)!)]
  }, [list, order])
  const shownNow = useMemo(() => shown && arrange(shown, Date.now(), Number(storage.get('matchOrderAt')) || 0), [shown, order])
  const [shake, setShake] = useState<string[]>([])
  const buzzed = useRef(false)
  useEffect(() => {
    if (!list) return
    const fresh = list.filter(m => m.pokeFresh).map(m => m.did)
    if (!fresh.length) { buzzed.current = false; return }
    if (buzzed.current) return
    buzzed.current = true
    setShake(fresh); if (isUnlocked()) buzz(); else onUnlock(() => { setShake(fresh); buzz(); setTimeout(() => setShake([]), 1600) })
    api('poke/seen', 'POST').catch(() => {})
    const id = setTimeout(() => setShake([]), 1600)
    return () => clearTimeout(id)
  }, [list])
  const poke = (did: string) => act(async () => { await api('poke', 'POST', { did }); setDone(t('pokeSent')); setShake([did]); buzz(); setTimeout(() => setShake([]), 1600); load() })
  const move = (did: string, to: number) => {
    const ids = (shown ?? []).map(m => m.did)
    const from = ids.indexOf(did)
    if (from < 0 || to < 0 || to >= ids.length || to === from) return
    ids.splice(to, 0, ids.splice(from, 1)[0]!)
    setOrder(ids); storage.set('matchOrder', JSON.stringify(ids)); storage.set('matchOrderAt', String(Date.now()))
  }
  const dragStart = (did: string, y: number) => {
    if (!rowsRef.current) return
    const rows = [...rowsRef.current.querySelectorAll<HTMLElement>('[data-did]')]
    const from = rows.findIndex(r => r.dataset.did === did)
    drag.current = { did, y0: y, from, mids: rows.map(r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2 }) }
    setDnd({ did, dy: 0, to: from })
  }
  const dragMove = (y: number) => {
    const d = drag.current
    if (!d) return
    let to = 0
    d.mids.forEach((m, i) => { if (i !== d.from && y > m) to++ })
    setDnd({ did: d.did, dy: y - d.y0, to })
  }
  const dragEnd = (commit: boolean) => {
    const d = drag.current
    drag.current = null
    if (d && commit) { const cur = dndRef.current; if (cur) move(d.did, cur.to) }
    setDnd(null)
  }
  const dndRef = useRef(dnd)
  dndRef.current = dnd
  useEffect(() => {
    const f = storage.get('focusMatch')
    if (!f || !list || sorting) return
    const el = document.querySelector<HTMLElement>(`[data-mdid="${CSS.escape(f)}"]`)
    storage.remove('focusMatch')
    if (!el) return
    el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
    el.classList.add('focusflash')
    setTimeout(() => el.classList.remove('focusflash'), 1800)
  }, [list, sorting, shownNow?.length])
  const syncing = useDmSync()
  return (
    <main>
      {invClub && <InviteToClub did={invClub} onClose={() => setInvClub(null)} />}
      {invPch && <Suspense fallback={null}><ChallengeSheet did={invPch} onClose={() => setInvPch(null)} /></Suspense>}
      <div className="mhead">
        <h1>{t('matches')}</h1>
        {!!list && list.length > 1 && <button type="button" className="ghost sortbtn" aria-pressed={sorting} onClick={() => setSorting(v => !v)}>{t(sorting ? 'sortDone' : 'sortList')}</button>}
      </div>
      {syncing && <p className="syncnote" role="status"><Icon name="renew" /><span>{t('dmSync')}</span></p>}
      {done && <p role="status" className="notice stickynote">{done}</p>}
      {sorting && !!shown && <section className="panel sortpanel">
        <p className="muted small">{t('sortHelp')}</p>
        <ul className="orows" ref={rowsRef}>
          {shown.map((m, i) => (
            <li key={m.did} data-did={m.did} className={`orow${dnd?.did === m.did ? ' dragging' : ''}${dnd && dnd.did !== m.did && dnd.to === i ? ' droptarget' : ''}`} style={dnd?.did === m.did ? { transform: `translateY(${dnd!.dy}px)` } : undefined}>
              <button type="button" className="ohandle" aria-label={t('moveHandle')} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); dragStart(m.did, e.clientY) }} onPointerMove={e => dragMove(e.clientY)} onPointerUp={() => dragEnd(true)} onPointerCancel={() => dragEnd(false)}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>
              </button>
              <Reveal did={m.did} compact rel={rel(m.did)} />
              <div className="oarrows">
                <button type="button" className="ghost" aria-label={t('moveUp')} disabled={i === 0} onClick={() => move(m.did, i - 1)}>▲</button>
                <button type="button" className="ghost" aria-label={t('moveDown')} disabled={i === shown.length - 1} onClick={() => move(m.did, i + 1)}>▼</button>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className="primary" onClick={() => setSorting(false)}>{t('sortDone')}</button>
      </section>}
      {list && !list.length && <div className="empty inline"><div className="orbs small" aria-hidden="true"><i className="o1" /><i className="o2" /></div><h2>{t('noMatches')}</h2><p className="muted">{t('noMatchesText')}</p></div>}
      {!sorting && !!shownNow?.length && <p id="swhelp" className="muted small swhelp">{t('swipeMatchHelp')}</p>}
      {!sorting && shownNow?.map(m => (
        <SwipeRow key={m.did} helpId="swhelp" leftLabel={t('unmatch')} rightLabel={t('report')} onLeft={() => { if (!busy && confirm(t('unmatchConfirm'))) act(async () => { await api('match', 'DELETE', { did: m.did }); setDone(t('unmatched')); load() }) }} onRight={() => setRep({ did: m.did, reason: 'acoso', detail: '' })}>
        <article data-mdid={m.did} className={`match${m.crushMutual ? ' crushmutual' : ''}${shake.includes(m.did) ? ' pokeshake' : ''}${m.pokeIn && Date.now() - m.pokeIn < 3 * 864e5 && m.pokeIn >= (m.pokeOut || 0) ? ' pokedin' : ''}`}>
          {m.crushMutual && <p className="crushtag"><Icon name="pin" /><Icon name="heart" />{t('crushMutual')}</p>}
          <Reveal did={m.did} dm tags={(m.presencial || m.virtual) ? <span className="mtags inline">{m.presencial && <span><Icon name="person" />{t('presencial')}</span>}{m.virtual && <span><Icon name="globe" />{t('virtual')}</span>}</span> : undefined} clubs={m.clubs} hobbies={m.hobbies} common={m.common} mood={m.mood} rel={rel(m.did)} extra={<>{!(list?.some(x => x.crush) && !m.crush) && <button type="button" className={m.crushMutual ? 'btn crushbtn on mutual' : m.crush ? 'btn crushbtn on' : 'btn crushbtn'} aria-pressed={!!m.crush} aria-label={t(m.crush ? 'crushOn' : 'crushSet')} title={t(m.crush ? 'crushOn' : 'crushSet')} disabled={busy} onClick={() => {
            if (m.crush) { if (confirm(t('crushRemove'))) act(async () => { await api('crush', 'DELETE'); setDone(t('crushRemoved')); load() }); return }
            if (!confirm(t('crushAsk'))) return
            act(async () => { const r = await api<{ mutual: boolean }>('crush', 'PUT', { did: m.did }); setDone(t(r.mutual ? 'crushMutualNow' : 'crushSaved')); if (r.mutual) playSound('mutual'); load() })
          }}><Icon name="heart" /></button>}<button type="button" className={`btn pokebtn${m.pokeCan ? ' ready' : ' cool'}${m.pokeCan && m.pokeIn > (m.pokeOut || 0) ? ' back' : ''}`} aria-disabled={!m.pokeCan} aria-label={t(!m.pokeCan ? 'pokeSent' : m.pokeIn > (m.pokeOut || 0) ? 'pokeBack' : 'pokeSend')} title={t(!m.pokeCan ? 'pokeSent' : m.pokeIn > (m.pokeOut || 0) ? 'pokeBack' : 'pokeSend')} disabled={busy} onClick={() => m.pokeCan ? poke(m.did) : setDone(t('err_poke_limit'))}><Icon name="poke" /></button></>} />
          <div className="modeact">
          {!(ed && ed.did === m.did) && !!m.hobbies?.length && <button type="button" className="ghost actbtn" onClick={() => setEd({ did: m.did, sel: m.myActs ?? [] })}>{t(m.myActs?.length ? 'actsChange' : 'actsPick')}</button>}
          <button type="button" className="ghost actbtn" onClick={() => setInvClub(m.did)}>{t('clubInviteTo')}</button>
          <button type="button" className="ghost actbtn pchbtn" aria-haspopup="dialog" onClick={() => setInvPch(m.did)}>{t('chTitle')}</button>
          </div>
          {(!!m.acts?.length || (!!m.myActs?.length && !(ed && ed.did === m.did))) && <div className="actsrow">
          {!!m.acts?.length && <div className="acts theirs"><span className="small">{t('actsTheirs')}</span><ul className="hobchips">{m.acts.map((h: string) => <li key={h} className={m.common.includes(h) ? 'shared' : ''}>{hobbyName(h, lc)}</li>)}</ul></div>}
          {!!m.myActs?.length && !(ed && ed.did === m.did) && <div className="acts mine"><span className="small">{t('actsMine')}</span><ul className="hobchips">{m.myActs.map((h: string) => <li key={h}>{hobbyName(h, lc)}</li>)}</ul></div>}
          </div>}
          {ed && ed.did === m.did && <div className="panel inner">
              <p className="muted small">{t('actsHelp')}</p>
              <div className="chips">{[...m.hobbies as string[]].sort((x, y) => +m.common.includes(y) - +m.common.includes(x)).map(h => { const on = ed.sel.includes(h); return <Pill key={h} on={on} onClick={() => setEd({ did: m.did, sel: on ? ed.sel.filter(x => x !== h) : ed.sel.length < 2 ? [...ed.sel, h] : ed.sel })}>{hobbyName(h, lc)}</Pill> })}</div>
              {ed.sel.length >= 2 && <p className="muted small">{t('actsMax')}</p>}
              <div className="row"><button className="primary" disabled={busy} onClick={() => act(async () => { await api('match/acts', 'PUT', { did: m.did, acts: ed.sel }); setEd(null); setDone(t('actsSaved')); load() })}>{t('actsSave')}</button><button className="ghost" onClick={() => setEd(null)}>{t('cancel')}</button></div>
            </div>}
          {!!m.langs?.length && <p className="muted small">{t('langsCard')}: {(m.langs as string[]).map(l => displayName(l, 'language', locale)).join(', ')}</p>}
          <p className="muted small">{isMood(m.mood) ? fmtDate(m.at, locale) : `${t('dmNote')} ${fmtDate(m.at, locale)}`}</p>
          {rep && rep.did === m.did && <div className="panel inner">
            <label>{t('reason')}<select value={rep.reason} onChange={e => setRep({ did: m.did, reason: e.target.value, detail: rep.detail })}>{['acoso', 'amenazas', 'sexual', 'suplantacion', 'spam', 'menor', 'datos_personales', 'discriminacion', 'fraude', 'otro'].map(r => <option key={r} value={r}>{t(r as Key)}</option>)}</select></label>
            {rep.reason === 'otro' && <label>{t('reportDetail')}<textarea className="reportdetail" rows={4} maxLength={500} value={rep.detail} onChange={e => setRep({ did: m.did, reason: rep.reason, detail: e.target.value })} aria-describedby="rdh" /><span id="rdh" className="muted small">{t('reportDetailHint')} {rep.detail.length}/500</span></label>}
            <p className="muted small">{t('reportNotice')}</p>
            <div className="row"><button className="primary" disabled={busy || (rep.reason === 'otro' && rep.detail.trim().length < 3)} onClick={() => act(async () => { await api('report', 'POST', rep.reason === 'otro' ? { did: m.did, reason: rep.reason, detail: rep.detail } : { did: m.did, reason: rep.reason }); setRep(null); setDone(t('reported')) })}>{t('send')}</button><button className="ghost" onClick={() => setRep(null)}>{t('cancel')}</button></div>
          </div>}
        </article>
        </SwipeRow>
      ))}
    </main>
  )
}

function AtlasPanel({ bare }: { bare?: boolean }) {
  const { t, me, reload } = useApp()
  const p = me.profile
  const [found, setFound] = useState<{ key: string; name: string } | null>(null)
  const [none, setNone] = useState(false)
  const [busy, act] = useAction()
  const check = () => act(async () => {
    setNone(false); setFound(null)
    const r: any = await api('atlas/lookup', 'POST')
    if (r?.found) setFound({ key: r.key, name: r.name }); else setNone(true)
  })
  const Wrap = bare ? 'div' : 'section'
  return (
    <Wrap className={bare ? 'atlasbare' : 'panel'}>
      {!bare && <h2>{t('atlasTitle')}</h2>}
      <p className="muted"><AtlasText text={t('atlasText')} /></p>
      {p.cityOn ? <>
        <p>{t('atlasOn', { name: p.city || '' })}</p>
        <button disabled={busy} onClick={() => act(async () => { await api('atlas', 'PUT', { on: false }); setFound(null); await reload() })}>{t('atlasOff')}</button>
      </> : <>
        {!found && <button disabled={busy} onClick={check}>{t('atlasCheck')}</button>}
        {none && <p className="muted" role="status">{t('atlasNone')}</p>}
        {found && <>
          <p role="status">{t('atlasFound', { name: found.name })}</p>
          <div className="row"><button className="primary" disabled={busy} onClick={() => act(async () => { await api('atlas', 'PUT', { on: true, key: found.key }); setFound(null); await reload() })}>{t('atlasUse')}</button><button className="ghost" disabled={busy} onClick={() => setFound(null)}>{t('cancel')}</button></div>
        </>}
      </>}
      <p className="muted small"><AtlasText text={t('atlasCredit')} /></p>
    </Wrap>
  )
}

export function Settings() {
  const { t, locale, me, reload, config } = useApp()
  const p = me.profile
  const [snd, setSnd] = useState(soundEnabled())
  const [lk, setLk] = useState(lockEnabled())
  const [lkOk, setLkOk] = useState<boolean | null>(null)
  const [lkMsg, setLkMsg] = useState('')
  useEffect(() => { lockSupported().then(setLkOk) }, [])
  const [pr, setPr] = useState(p.presencial)
  const [vi, setVi] = useState(p.virtual)
  const [h, setH] = useState<string[]>(p.hobbies)
  const [country, setCountry] = useState<string>(p.country ?? '')
  const [prefC, setPrefC] = useState<string[]>(p.prefCountries ?? [])
  const [langs, setLangs] = useState<string[]>(p.langs ?? [])
  const countries = useMemo(() => COUNTRIES.map(c => [c, displayName(c, 'region', locale)] as const).sort((a, b) => a[1].localeCompare(b[1], locale)), [locale])
  const [msg, setMsg] = useState('')
  const [busy, act] = useAction()
  const days = me.window.daysLeft
  const showRenew = me.window.open && !me.window.renewed
  const togglePush = (on: boolean) => act(async () => {
    if (!on) { await api('push', 'DELETE'); try { (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe() } catch {} await reload(); return }
    const r = await enablePush(config.vapid, config.apns)
    if (r === 'denied') setMsg(t('pushDenied')); else if (r === 'unavailable') setMsg(t('pushUnavailable'))
    await reload()
  })
  return (
    <main>
      <h1>{t('settings')}</h1>
      {msg && <p className="notice" role="status">{msg}</p>}
      <section className="panel">
        <h2>{t('status')}</h2>
        <p>{p.suspended ? t('suspended') : t('active')}. {t('validUntil')} {fmtDate(p.validUntil, locale)}.</p>
        {p.suspended && <div className="notice error" role="status"><b>{t('suspTitle')}</b><p>{t('suspBody', { reason: p.suspension?.reason || t('suspNoReason'), date: p.suspension?.at ? fmtDate(p.suspension.at, locale) : '' })}</p></div>}
        {showRenew && <><p className="muted">{t(days === 1 ? 'windowDay' : 'windowDays', { n: days })} {t('windowText')}</p><button className="primary" disabled={busy} onClick={() => act(async () => { await api('renew', 'POST'); await reload(); setMsg(t('renewed')) })}><Icon name="renew" />{t('renew')}</button></>}
        {me.window.renewed && me.window.open && <p className="muted">{t('renewed')}</p>}
      <div className="substatus">
        <h3>{t('lockTitle')}</h3>
        <p className="muted">{t('lockText')}</p>
        {lkOk === false && <p className="muted small">{t('lockNo')}</p>}
        <label className="check"><input type="checkbox" checked={lk} disabled={lkOk !== true && !lk} onChange={async e => {
          const on = e.target.checked
          setLkMsg('')
          if (on) { if (await lockEnable(p.name || 'Mutual', t('lockTitle'))) setLk(true); else setLkMsg(t('lockEnableFail')) }
          else if (await lockVerify(t('lockTitle'))) { lockDisable(); setLk(false) }
          else setLkMsg(t('lockFail'))
        }} /><span>{t('lockOn')}</span></label>
        {!!lkMsg && <p className="error small" role="alert">{lkMsg}</p>}
      </div>
      </section>
      <section className="panel">
        <h2>{t('soundTitle')}</h2>
        <p className="muted">{t('soundText')}</p>
        <label className="check"><input type="checkbox" checked={snd} onChange={e => { setSoundEnabled(e.target.checked); setSnd(e.target.checked); if (e.target.checked) playSound('bell') }} /><span>{t('soundOn')}</span></label>
      </section>
      <section className="panel">
        <Install />
        <p className="followus">{t('followUs')} <a href="https://bsky.app/profile/mutual.app.leafplaza.eu" target="_blank" rel="noopener noreferrer">@mutual.app.leafplaza.eu</a></p>
      </section>
      <section className="panel">
        <h2>{t('hobbiesPanel')}</h2>
        <ModePicker presencial={pr} virtual={vi} onChange={(a, b) => { setPr(a); setVi(b) }} />
        <HobbyPicker value={h} onChange={setH} />
        <button className="primary" disabled={busy || (!pr && !vi)} onClick={() => act(async () => { await api('profile', 'PUT', { presencial: pr, virtual: vi, hobbies: h }); await reload(); setMsg(t('saved')) })}>{t('save')}</button>
      </section>
      <section className="panel">
        <h2>{t('commPanel')}</h2>
        <CodePicker title={t('langsTitle')} hint={t('langsHint', { n: MAX_LANGS })} options={LANGS} value={langs} max={MAX_LANGS} kind="language" onChange={setLangs} />
        <fieldset>
          <legend>{t('countryTitle')}</legend>
          <p className="muted small">{t('countryHint')}</p>
          <select aria-label={t('countryTitle')} value={country} onChange={e => setCountry(e.target.value)}><option value="">{t('countryNone')}</option>{countries.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
        </fieldset>
        <CodePicker title={t('prefCountriesTitle')} hint={t('prefCountriesHint', { n: MAX_PREF_COUNTRIES })} options={COUNTRIES} value={prefC} max={MAX_PREF_COUNTRIES} kind="region" onChange={setPrefC} />
        <button className="primary" disabled={busy} onClick={() => act(async () => { await api('profile', 'PUT', { presencial: p.presencial, virtual: p.virtual, hobbies: p.hobbies, country: country || null, prefCountries: prefC, langs }); await reload(); setMsg(t('saved')) })}>{t('save')}</button>
      </section>
      <AtlasPanel />
      <section className="panel">
        <h2>{t('showClubsSetting')}</h2>
        <p className="muted">{t(p.showClubs ? 'showClubsOn' : 'showClubsOff')}</p>
        <label className="mutualtoggle"><input type="checkbox" checked={!!p.showClubs} disabled={busy} onChange={e => { const on = e.target.checked; act(async () => { await api('show-clubs', 'PUT', { on }); await reload(); setMsg(t('saved')) }) }} /><span>{t('showClubsLabel')}</span></label>
      </section>
      <section className="panel">
        <h2>{t('wideSetting')}</h2>
        <p className="muted">{t(p.wide ? 'wideOnText' : 'wideOffText')}</p>
        <label className="mutualtoggle"><input type="checkbox" checked={!!p.wide} disabled={busy} onChange={e => { const on = e.target.checked; act(async () => { await api('wide', 'PUT', { on }); await reload(); setMsg(t('saved')) }) }} /><span>{t('wideLabel')}</span></label>
      </section>
      <section className="panel">
        <h2>{t('push')}</h2>
        <p className="muted">{t('pushText')}</p>
        {inApp() ? <p className="muted">{t('pushInApp')}</p> : <div className="row">
          <button disabled={busy || (!p.push && !pushSupported(config))} onClick={() => togglePush(!p.push)}>{p.push ? t('pushOff') : t('pushOn')}</button>
          {p.push && <button className="ghost" disabled={busy} onClick={() => act(async () => {
            setMsg(t('pushTesting'))
            try { const r = await testPush(); setMsg(r.result === 'ok' ? t('pushTestOk') : r.result === 'gone' ? t('pushTestGone') : t('pushTestFail', { status: r.status || '-', service: r.service })); if (r.result === 'gone') await reload() } catch (e) { setMsg(''); throw e }
          })}>{t('pushTest')}</button>}
        </div>}
        {p.push && <fieldset className="pushmode"><legend>{t('pushMode')}</legend>
          {(['instant', 'grouped'] as const).map(m => <label className="check" key={m}><input type="radio" name="pushmode" disabled={busy} checked={p.pushMode === m} onChange={() => act(async () => { await api('push/mode', 'PUT', { mode: m }); await reload(); setMsg(t('pushModeSaved')) })} /><span>{m === 'instant' ? t('pushInstant') : t('pushGrouped')}</span></label>)}
          {p.pushMode === 'grouped' && <p className="muted small">{t('pushGroupedHint')}</p>}
        </fieldset>}
      </section>
      <section className="panel">
        <h2>{t('feedbackTitle')}</h2>
        <p className="muted">{t('feedbackText')}</p>
        <p className="small"><b>@{FEEDBACK_HANDLE}</b></p>
        <div className="row fbrow">
          <a className="btn primary" aria-label={t('feedbackBsky')} href={feedbackLinks.bluesky} target="_blank" rel="noopener noreferrer"><Icon name="external" /><BskyMark /></a>
        </div>
      </section>
      <section className="panel">
        <div className="row">
          <button disabled={busy} onClick={() => act(async () => { const d = await api('export'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = 'mutual-datos.json'; a.click() })}>{t('export')}</button>
          <button onClick={() => act(async () => { await dropNativePush(); await api('auth/logout', 'POST'); location.hash = ''; await reload() })}>{t('logout')}</button>
          <a className="btn" href="#/people">{t('peopleCta')}</a>
          {me.admin && <a className="btn" href="#/admin">{t('admin')}</a>}
        </div>
        <p className="muted small">{t('deleteWarn')}</p>
        <button className="danger" disabled={busy} onClick={() => confirm(t('deleteWarn')) && act(async () => { await api('profile', 'DELETE'); location.hash = ''; await reload() })}>{t('deleteProfile')}</button>
      </section>
      <p className="replayrow"><button type="button" className="ghost" onClick={() => { location.hash = '#/welcome' }}>{t('replayWelcome')}</button></p>
      <LegalLinks />
      <p className="muted small osnote">{t('openSource')} <a href="https://github.com/juanst6n/mutual/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">AGPL-3.0-or-later</a>.</p>
      <p className="appver"><a href="/diag.html" aria-label={`Version ${APP_VERSION}. Diagnóstico`}>v{APP_VERSION}</a></p>
      <p className="appver"><a href="/diag">Diag</a></p>
    </main>
  )
}

export function Admin() {
  const { t, locale, say } = useApp()
  const [list, setList] = useState<any[] | null>(null)
  const [busy, act] = useAction()
  const load = () => api<any[]>('admin/reports').then(setList).catch(say)
  useEffect(() => { load() }, [])
  return (
    <main>
      <p><a className="btn ghost" href="#/settings">{t('back')}</a></p>
      <h1>{t('admin')}</h1>
      {list && !list.length && <p>{t('noReports')}</p>}
      {list?.map(r => <article className="panel" key={r.id}>
        {r.club ? <>
          <p className="muted small">{t('reportClubAbout')}</p>
          {r.club.gone ? <p>{t('reportClubGone')}</p> : <>
            <div className="ccard plain"><span className="cmasc" aria-hidden="true"><MoodArt id={r.club.mascot} /></span><span className="cbody"><b>{r.club.name}</b><span className="ctags"><span className="ctag hob">{r.club.hobby === CLUB_GENERAL ? t('clubGeneral') : hobbyName(r.club.hobby, locale)}</span><span className={`ctag ${r.club.mode}`}>{t(r.club.mode)}{r.club.city ? ' · ' + r.club.city : ''}</span></span><span className="muted small">{t('clubMembersN', { n: r.club.members })}{r.club.status === 'suspended' ? ' · ' + t('clubSuspended') : ''}</span></span></div>
            <p className="muted small repby">{t('clubModerator')}</p>
            <Reveal did={r.club.mod} compact />
          </>}
        </> : <>
          <p className="muted small">{t('reportAbout')}</p>
          <Reveal did={r.did} compact />
        </>}
        <p className="muted small repby">{t('reportBy')}</p>
        {r.rep ? <Reveal did={r.rep} compact /> : <p className="muted small">{t('reportByNone')}</p>}
        <p>{t(r.reason as Key)}. <span className="muted">{fmtDate(r.at, locale)}</span> {!r.club && <a className="small" href={`https://bsky.app/profile/${r.did}`} target="_blank" rel="noopener noreferrer" aria-label={t('openBlueskyLabel')}><BskyMark /></a>}</p>
        {r.detail && <p className="reportbox"><strong>{t('reportDetailLabel')}:</strong> {r.detail}</p>}
        <div className="row"><button disabled={busy} onClick={() => act(async () => { await api(`admin/reports/${r.id}`, 'POST', { action: 'dismiss' }); load() })}>{t('dismiss')}</button><button disabled={busy} onClick={() => act(async () => { await api(`admin/reports/${r.id}`, 'POST', { action: 'accept' }); load() })}>{t('accept')}</button><button className="danger" disabled={busy} onClick={() => act(async () => { await api(`admin/reports/${r.id}`, 'POST', { action: 'suspend' }); load() })}>{t('suspend')}</button></div>
      </article>)}
    </main>
  )
}

export { Logo }


export function People({ onMatch }: { onMatch: (did: string) => void }) {
  const { t, me, say } = useApp()
  const ym = madridYm()
  const [list, setList] = useState<Person[]>([])
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [done, setDone] = useState(false)
  const [saved, setSaved] = useState<Set<string>>(() => { try { return new Set(JSON.parse(storage.get(pickedKey(ym)) ?? '[]')) } catch { return new Set() } })
  const [sel, setSel] = useState<Set<string>>(saved)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const infoKey = 'pickedInfo-' + ym
  const [extras, setExtras] = useState<Record<string, Person>>(() => { try { return JSON.parse(storage.get(infoKey) ?? '{}') } catch { return {} } })
  const [q, setQ] = useState('')
  const [found, setFound] = useState<Person[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [mutualOnly, setMutualOnly] = useState(() => storage.get('mutualOnly') === '1')
  const [mut, setMut] = useState<{ ids: string[]; next: number; shown: Person[] } | null>(null)
  const moreMutual = async (cur: typeof mut) => {
    setLoading(true); setFailed(false)
    try {
      const ids = cur?.ids ?? (await loadGraph(me.did)).mutuals
      const start = cur?.next ?? 0
      const page = ids.slice(start, start + 50)
      const prof = await profilesFor(page)
      const add: Person[] = []
      for (const d of page) { const p = prof.get(d); if (p) add.push({ did: d, handle: p.handle, name: p.name, avatar: p.avatar }) }
      setMut({ ids, next: start + page.length, shown: [...(cur?.shown ?? []), ...add] })
    } catch { setFailed(true) } finally { setLoading(false) }
  }
  useEffect(() => { if (mutualOnly && !mut) moreMutual(null) }, [mutualOnly])
  useEffect(() => {
    if (q.trim().replace(/^@/, '').length < 2) { setFound(null); setSearching(false); return }
    setSearching(true)
    const ctl = new AbortController()
    const id = setTimeout(async () => {
      try { setFound((await searchPeople(q, ctl.signal)).filter(p => p.did !== me.did)) } catch { if (!ctl.signal.aborted) setFound([]) } finally { if (!ctl.signal.aborted) setSearching(false) }
    }, 350)
    return () => { clearTimeout(id); ctl.abort() }
  }, [q])
  const [busy, act] = useAction()
  const more = async (c?: string) => {
    setLoading(true); setFailed(false)
    try {
      const r = await followsPage(me.did, c)
      setList(cur => { const have = new Set(cur.map(p => p.did)); return [...cur, ...r.items.filter(p => !have.has(p.did))] })
      setCursor(r.cursor); if (!r.cursor) setDone(true)
    } catch { setFailed(true) } finally { setLoading(false) }
  }
  useEffect(() => { more() }, [])
  const toggle = (d: string, p?: Person) => {
    if (p && !sel.has(d)) setExtras(cur => ({ ...cur, [d]: p }))
    setSel(cur => { const n = new Set(cur); n.has(d) ? n.delete(d) : n.add(d); return n })
  }
  const save = () => act(async () => {
    const add = [...sel].filter(d => !saved.has(d))
    const del = [...saved].filter(d => !sel.has(d))
    let first: string | null = null
    for (let i = 0; i < add.length; i += 100) {
      const r = await api<any>('like', 'POST', { dids: add.slice(i, i + 100) })
      if (!first && r.matches?.length) first = r.matches[0]
    }
    for (const d of del) await api('like', 'DELETE', { did: d })
    storage.set(pickedKey(ym), JSON.stringify([...sel])); storage.set(infoKey, JSON.stringify(Object.fromEntries([...sel].filter(d => extras[d]).map(d => [d, extras[d]])))); storage.set('peopleSeen', '1')
    setSaved(new Set(sel))
    location.hash = '#/'
    if (first) onMatch(first)
  }).catch(say)
  const row = (p: Person, extra: boolean) => {
    const on = sel.has(p.did)
    return (
      <li key={(extra ? 'x' : 'f') + p.did} className={on ? 'prow on' : 'prow'}>
        {p.avatar ? <img className="avatar sm" src={p.avatar} alt="" loading="lazy" /> : <span className="avatar sm" aria-hidden="true">{(p.name || '?')[0]?.toUpperCase()}</span>}
        <span className="who"><strong>{p.name}</strong><span className="muted small">@{p.handle}</span></span>
        <button type="button" role="checkbox" aria-checked={on} aria-label={`${t('wantMeet')}: ${p.name}`} className={on ? 'pick on' : 'pick'} onClick={() => toggle(p.did, extra ? p : undefined)}><Icon name={on ? 'check' : 'heart'} /></button>
      </li>
    )
  }
  const dirty = sel.size !== saved.size || [...sel].some(d => !saved.has(d))
  return (
    <main className="people">
      <h1>{t('peopleTitle')}</h1>
      <p className="lede">{t('peopleText')}</p>
      <p className="muted small">{t('peoplePrivate')}</p>
      <label className="search"><span className="sr">{t('peopleSearch')}</span>
        <input type="search" inputMode="search" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t('peopleSearchPh')} value={q} onChange={e => setQ(e.target.value)} />
      </label>
      {q.trim().length >= 2 && <section aria-live="polite">
        {searching && <p className="muted small">{t('loading')}</p>}
        {!searching && found && !found.length && <p className="muted small">{t('peopleNoResults')}</p>}
        {found && found.length > 0 && <ul className="plist">{found.map(p => row(p, true))}</ul>}
      </section>}
      {Object.keys(extras).filter(d => sel.has(d) && !list.some(p => p.did === d)).length > 0 && <>
        <h2 className="small">{t('peopleAdded')}</h2>
        <ul className="plist">{Object.keys(extras).filter(d => sel.has(d) && !list.some(p => p.did === d)).map(d => row(extras[d]!, true))}</ul>
      </>}
      <MutualToggle on={mutualOnly} onChange={v => { setMutualOnly(v); storage.set('mutualOnly', v ? '1' : '0') }} />
      <h2 className="small">{t(mutualOnly ? 'peopleMutuals' : 'peopleFollowing')}</h2>
      <ul className="plist">
        {(mutualOnly ? mut?.shown ?? [] : list).map(p => row(p, false))}
      </ul>
      {failed && <div className="empty inline"><h2>{t('err_graph_unavailable')}</h2><button onClick={() => mutualOnly ? moreMutual(mut) : more(cursor)}>{t('deckRefresh')}</button></div>}
      {mutualOnly && !failed && (!mut || mut.next < mut.ids.length) && <button className="ghost big" disabled={loading} onClick={() => moreMutual(mut)}>{loading ? t('loading') : t('seeMore')}</button>}
      {mutualOnly && mut && !mut.ids.length && <p className="muted">{t('peopleNoMutuals')}</p>}
      {!mutualOnly && !done && !failed && <button className="ghost big" disabled={loading} onClick={() => more(cursor)}>{loading ? t('loading') : t('seeMore')}</button>}
      {!mutualOnly && done && !list.length && <p className="muted">{t('peopleNone')}</p>}
      <div className="stickybar">
        <button className="primary big" disabled={busy || !dirty} onClick={save}>{t('peopleSave')} ({sel.size})</button>
        <a className="btn ghost" href="#/">{t('peopleLater')}</a>
      </div>
    </main>
  )
}


let installEvent: any = null
if (typeof window !== 'undefined') window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e })

export function Install() {
  const { t } = useApp()
  const [can, setCan] = useState(!!installEvent)
  useEffect(() => { const f = () => setCan(true); window.addEventListener('beforeinstallprompt', f); return () => window.removeEventListener('beforeinstallprompt', f) }, [])
  const standalone = typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true)
  if (standalone || inApp()) return null
  return (
    <details className="install">
      <summary>{t('installTitle')}</summary>
      <div className="installbody">
        {can && <button className="primary" onClick={async () => { const e = installEvent; if (!e) return; installEvent = null; setCan(false); try { await e.prompt() } catch { /* sin efecto */ } }}>{t('installNow')}</button>}
        <h3>iPhone</h3>
        <ol><li>{t('installIos1')}</li><li>{t('installIos2')}</li><li>{t('installIos3')}</li></ol>
        <h3>Android</h3>
        <ol><li>{t('installAnd1')}</li><li>{t('installAnd2')}</li></ol>
        <p className="muted small">{t('installNote')}</p>
      </div>
    </details>
  )
}

export function Shuffle() {
  const { t } = useApp()
  return <div className="shuffle" role="status" aria-label={t('loading')}>{[0, 1, 2, 3].map(k => <i key={k} className={`sc c${k}`} style={{ animationDelay: `${-(((4 - k) % 4) * 0.8)}s` }}><b /><u /><u /></i>)}</div>
}

type AlertItem = { key: string; at: number; unread: boolean; kind: string; ref?: string | null; n?: number | null; news?: NewsItem; text?: string }

function AlertRow({ a, onGo, onExpand, club }: { a: AlertItem; onGo: () => void; onExpand?: () => void; club?: string }) {
  const { t, locale, me } = useApp()
  const [name, setName] = useState('')
  useEffect(() => { if ((a.kind === 'match' || a.kind === 'acts' || a.kind === 'crush' || a.kind === 'poke') && a.ref) publicProfile(a.ref).then(p => setName(p?.name || p?.handle || '')) }, [a.ref])
  const days = me.window.daysLeft
  const [icon, text, href] = a.kind === 'match' ? ['matches', t('alertMatch', { name: name || t('someone') }), '#/matches']
    : a.kind === 'crush' ? ['heart', t('alertCrush', { name: name || t('someone') }), '#/matches']
    : a.kind === 'poke' ? ['poke', t('alertPoke', { name: name || t('someone') }), '#/matches']
    : a.kind === 'acts' ? ['heart', t('alertActs', { name: name || t('someone') }), '#/matches']
    : a.kind === 'gone' ? ['person', t('alertGone'), '#/matches']
    : a.kind === 'expired' ? ['person', t(a.n === 1 ? 'alertExpired1' : 'alertExpiredN', { n: a.n ?? 0 }), '#/matches']
    : a.kind === 'report' ? ['bell', t('alertReport'), '#/admin']
    : a.kind === 'reportdone' ? ['check', t(a.ref === 'accepted' ? 'alertReportDoneA' : a.ref === 'rejected' ? 'alertReportDoneR' : 'alertReportDone'), '#/admin']
    : a.kind === 'reportres' ? ['check', t(a.ref === 'accepted' ? 'alertReportAccepted' : 'alertReportRejected'), '#/']
    : a.kind === 'renew' ? ['check', `${t(days === 1 ? 'windowDay' : 'windowDays', { n: days })} ${t('windowText')}`, '#/renew']
    : a.kind === 'dm' ? ['mail', a.text ?? '', '#/messages']
    : a.kind === 'clubreq' ? ['clubs', t('alertClubReq'), a.ref ? '#/clubs/' + a.ref : '#/clubs']
    : a.kind === 'clubinv' ? ['clubs', t('alertClubInv'), '#/clubs']
    : a.kind === 'clubin' ? ['clubs', t('alertClubIn'), a.ref ? '#/clubs/' + a.ref : '#/clubs']
    : a.kind === 'clubmod' ? ['clubs', t('alertClubMod'), a.ref ? '#/clubs/' + a.ref : '#/clubs']
    : a.kind === 'clubnew' ? ['clubs', t('alertClubNew'), a.ref ? '#/clubs/' + a.ref : '#/clubs']
    : a.kind === 'pchinv' ? ['deck', t('alertPchInv'), a.ref ? '#/parchis/' + a.ref : '#/parchis']
    : a.kind === 'pchturn' ? ['deck', t('alertPchTurn'), a.ref ? '#/parchis/' + a.ref : '#/parchis']
    : a.kind === 'pchend' ? ['deck', t('alertPchEnd'), a.ref ? '#/parchis/' + a.ref : '#/parchis']
    : a.kind === 'pchyes' ? ['deck', t('alertPchYes'), a.ref ? '#/parchis/' + a.ref : '#/parchis']
    : a.kind === 'pchno' ? ['deck', t('alertPchNo'), a.ref ? '#/parchis/' + a.ref : '#/parchis']
    : a.kind === 'tpinv' ? ['deck', t('alertTpInv'), a.ref ? '#/topo/' + a.ref : '#/parchis']
    : a.kind === 'tpturn' ? ['deck', t('alertTpTurn'), a.ref ? '#/topo/' + a.ref : '#/parchis']
    : a.kind === 'tpend' ? ['deck', t('alertTpEnd'), a.ref ? '#/topo/' + a.ref : '#/parchis']
    : a.kind === 'tpyes' ? ['deck', t('alertTpYes'), a.ref ? '#/topo/' + a.ref : '#/parchis']
    : a.kind === 'tpno' ? ['deck', t('alertTpNo'), '#/parchis']
    : a.kind === 'clubclosed' ? ['clubs', t('alertClubClosed', { name: a.ref ?? '' }), '#/clubs']
    : ['heart', a.news ? newsText(a.news, locale) : '', '#/']
  const go = (e: { preventDefault: () => void }) => { if (onExpand) { e.preventDefault(); onExpand(); return } if (a.kind === 'match' || a.kind === 'crush' || a.kind === 'acts' || a.kind === 'poke') { if (a.ref) storage.set('focusMatch', a.ref) } onGo() }
  return (
    <a className={`arow${a.unread ? ' unread' : ''}`} href={href} onClick={go} aria-expanded={onExpand ? false : undefined}>
      <span className="aico"><Icon name={icon} /></span>
      <span className="atxt">{club && <b className="aclub">{club}</b>}<span>{text}</span>{a.at > 0 && <span className="muted small">{fmtDate(a.at, locale)}</span>}</span>
      {a.unread && <i className="adot" role="img" aria-label={t('alertNew')} />}
    </a>
  )
}

const ALERT_GROUPS = [
  { id: 'report', title: 'grpReports', icon: 'bell', stack: false },
  { id: 'clubperm', title: 'grpClubPerm', icon: 'clubs', stack: true },
  { id: 'news', title: 'grpNews', icon: 'heart', stack: false },
  { id: 'crush', title: 'grpCrush', icon: 'heart', stack: false },
  { id: 'match', title: 'grpMatch', icon: 'matches', stack: true },
  { id: 'dm', title: 'grpMsgs', icon: 'mail', stack: true },
  { id: 'poke', title: 'grpPokes', icon: 'poke', stack: true },
  { id: 'pch', title: 'gamesMutual', icon: 'deck', stack: true },
  { id: 'club', title: 'grpClubs', icon: 'clubs', stack: true },
  { id: 'other', title: 'grpOther', icon: 'bell', stack: false },
  { id: 'reportdone', title: 'grpReportsDone', icon: 'check', stack: true }
] as const

function AlertGroup({ g, rows, onGo, clubs }: { g: (typeof ALERT_GROUPS)[number]; rows: AlertItem[]; onGo: () => void; clubs: Map<string, string> }) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  const stacked = g.stack && rows.length > 1 && !open
  const shown = stacked ? rows.slice(0, 1) : rows
  return (
    <section id={`agrp-${g.id}`} className={`agrp g-${g.id}`} aria-label={t(g.title as Key)}>
      <h3><Icon name={g.icon} />{t(g.title as Key)}{rows.length > 1 && <span className="gcount">{rows.length}</span>}</h3>
      <div className={stacked ? 'gstack stacked' : 'gstack'}>{shown.map(a => <AlertRow key={a.key} a={a} onGo={onGo} onExpand={stacked ? () => setOpen(true) : undefined} club={a.kind.startsWith('club') && a.kind !== 'clubclosed' && a.ref ? clubs.get(a.ref) : undefined} />)}</div>
      {g.stack && rows.length > 1 && <button type="button" className="gtoggle" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? t('stackClose') : t('stackOpen', { n: rows.length })}</button>}
    </section>
  )
}

export function AlertsPanel({ onRead, onClose }: { onRead: () => void; onClose: () => void }) {
  const { t, me, say } = useApp()
  const [items, setItems] = useState<AlertItem[] | null>(null)
  const [clubs, setClubs] = useState<Map<string, string>>(new Map())
  useEffect(() => { api<any>('clubs').then(x => setClubs(new Map([...(x.clubs ?? []), ...(x.invitations ?? []), ...(x.offers ?? [])].map((c: any) => [String(c.id), String(c.name)])))).catch(() => {}) }, [])
  useEffect(() => {
    let ok = true
    ;(async () => {
      try {
        const srv = await api<any[]>('alerts')
        const seen = Number(storage.get('newsSeen')) || null
        const ym = madridYm()
        const list: AlertItem[] = srv.map(x => ({ key: 's' + x.id, at: x.at, unread: !x.read, kind: x.kind, ref: x.ref, n: x.n }))
        const latest = NEWS[0]
        if (latest) list.push({ key: 'n' + latest.v, at: latest.at, unread: latest.v > (seen ?? NEWS_DEFAULT_SEEN), kind: 'news', news: latest })
        if (me.window.open && !me.window.renewed) list.push({ key: 'renew', at: me.now, unread: storage.get('renewSeen') !== ym, kind: 'renew' })
        try {
          if (localStorage.getItem('dmdid') === me.did) {
            const dm = await import('./dm.ts')
            const ms = await api<any[]>('matches')
            for (const c of await dm.convos(me.did, new Set(ms.map(m => String(m.did))), await clubConvos())) if (!c.group && c.unread > 0) list.push({ key: 'd' + c.id, at: Date.parse(c.at) || 0, unread: true, kind: 'dm', text: c.name })
          }
        } catch { /* sin mensajes */ }
        list.sort((x, y) => y.at - x.at)
        if (!ok) return
        setItems(list)
        await api('alerts/read', 'POST')
        storage.set('newsSeen', String(NEWS[0]!.v)); storage.set('renewSeen', ym)
        onRead()
      } catch (e) { say(e) }
    })()
    return () => { ok = false }
  }, [])
  const bucket = (a: AlertItem) => a.kind === 'report' ? 'report' : a.kind === 'reportdone' ? 'reportdone' : a.kind === 'news' ? 'news' : a.kind === 'crush' ? 'crush' : a.kind === 'match' || a.kind === 'acts' ? 'match' : a.kind === 'dm' ? 'dm' : a.kind === 'poke' ? 'poke' : a.kind.startsWith('pch') || a.kind.startsWith('tp') ? 'pch' : a.kind === 'clubreq' || a.kind === 'clubinv' || a.kind === 'clubmod' ? 'clubperm' : a.kind.startsWith('club') ? 'club' : 'other'
  return (
    <div className="alertlist" role="group" aria-label={t('alertsTitle')}>
      <div className="ahead">
        <h2>{t('alertsTitle')}</h2>
        {!!items?.some(a => a.unread && a.kind !== 'dm') && <button type="button" className="amark" onClick={() => setItems(l => l && l.map(a => a.kind === 'dm' ? a : { ...a, unread: false }))} aria-label={t('alertsMarkRead')}><Icon name="check" /><span>{t('alertsMarkRead')}</span></button>}
      </div>
      {!items && <p className="muted small">{t('loading')}</p>}
      {items && !items.length && <p className="muted small">{t('alertsEmpty')}</p>}
      {items && !!items.length && <nav className="asum" aria-label={t('alertsSummary')}>{ALERT_GROUPS.map(g => { const n = items.filter(a => a.unread && bucket(a) === g.id).length; return n ? <button key={g.id} type="button" className={`achip g-${g.id}`} aria-label={`${t(g.title as Key)}: ${n}`} onClick={() => document.getElementById(`agrp-${g.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><Icon name={g.icon} /><b>{n}</b></button> : null })}</nav>}
      {items && ALERT_GROUPS.map(g => ({ g, rows: items.filter(a => bucket(a) === g.id).sort((a, b) => +b.unread - +a.unread || b.at - a.at) })).filter(x => x.rows.length).sort((a, b) => +b.rows.some(r => r.unread) - +a.rows.some(r => r.unread)).map(({ g, rows }) => <AlertGroup key={g.id} g={g} rows={rows} onGo={onClose} clubs={clubs} />)}
    </div>
  )
}

export function Spaces() {
  const { t } = useApp()
  return (
    <main className="spaces">
      <div className="spacesmascot" aria-hidden="true"><MoodArt id="sol" /></div>
      <p className="spacesbanner" role="status">{t('spacesSoon')}</p>
    </main>
  )
}
