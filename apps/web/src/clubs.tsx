import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError, BskyMark, fmtDate, Icon, profilesFor, storage, useApp, type Profile } from './app.tsx'
import { MoodArt } from './moods.tsx'
import { MOOD_IDS, type MoodId } from '../../../packages/core/moods.ts'
import { HOBBY_IDS } from '../../../packages/core/hobbies.ts'
import { CLUB_GENERAL } from '../../../packages/core/clubs.ts'
import type { Key } from '../../../packages/i18n/index.ts'
import { hobbyName } from '../../../packages/i18n/web.ts'
import * as dm from './dm.ts'
import { DmSheet, ModerationSheet, ProfileSheet } from './views.tsx'

interface Club { id: string; name: string; hobby: string; mode: 'presencial' | 'virtual'; city: string | null; mascot: MoodId; mod: string; pin?: string; convoId: string | null; status: string; open?: boolean; mutuals?: number; role?: string; members?: number; pending?: number; lastProp?: number; joinedAt?: number; expiresAt?: number; invitedBy?: string }
interface Detail { club: Club; mod: boolean; members: { did: string; role: string; joinedAt: number }[]; props: { id: string; did: string; title: string; day: string | null; going: number; mine: boolean }[]; requests: { did: string; invitedBy: string | null; at: number }[]; offer: { expiresAt: number } | null }
const REASONS = ['acoso', 'amenazas', 'sexual', 'suplantacion', 'spam', 'menor', 'datos_personales', 'discriminacion', 'fraude', 'otro']

const who = (p: Map<string, Profile>, did: string | null | undefined) => (did ? (p.get(did)?.handle ? '@' + p.get(did)!.handle : p.get(did)?.name || did.slice(0, 18) + '…') : '')
const chatErr = (e: string | undefined): Key => e === 'UserForbidsGroups' || e === 'NotFollowedBySender' ? 'clubErrGroups' : e === 'BlockedActor' || e === 'BlockedSubject' ? 'clubErrBlocked' : e === 'MemberLimitReached' ? 'clubErrFull' : e === 'noconn' ? 'clubNeedDm' : 'clubErr'
const apiErr = (e: unknown): Key => { const m = String((e as any)?.message ?? e); return m.includes('club_full') ? 'clubErrFull' : m.includes('club_limit') ? 'clubErrLimit' : m.includes('not_allowed') ? 'clubErrBlocked' : 'clubErr' }

function Tags({ c }: { c: Pick<Club, 'hobby' | 'mode' | 'city'> }) {
  const { t, locale } = useApp()
  return (
    <span className="ctags">
      <span className="ctag hob">{c.hobby === CLUB_GENERAL ? t('clubGeneral') : hobbyName(c.hobby, locale)}</span>
      <span className={`ctag ${c.mode}`}>{t(c.mode)}{c.city ? ' · ' + c.city : ''}</span>
    </span>
  )
}

function NeedDm({ text }: { text?: Key }) {
  const { t, me } = useApp()
  return <div className="cnote warn"><p>{t(text ?? 'clubNeedDm')}</p><button type="button" className="primary" onClick={() => dm.startConnect(me.did)}>{t('clubConnect')}</button></div>
}

export function Clubs({ sub }: { sub: string }) {
  if (sub === 'new') return <ClubCreate />
  if (sub) return <ClubDetail key={sub} id={sub} />
  return <ClubList />
}

function OpenItem({ c, busy, onJoin, onSkip }: { c: Club; busy: boolean; onJoin: (c: Club) => void; onSkip: (c: Club) => void }) {
  const { t } = useApp()
  return <div className="cdecide"><ClubCard c={c} plain extra={c.mutuals ? t('clubOpenMutuals', { n: c.mutuals }) : undefined} /><div className="crow"><button type="button" className="ghost" disabled={busy} onClick={() => onSkip(c)}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => onJoin(c)}>{t('clubOpenJoin')}</button></div></div>
}

function OpenSearch({ busy, onJoin, onSkip, onBack }: { busy: boolean; onJoin: (c: Club) => void; onSkip: (c: Club) => void; onBack: () => void }) {
  const { t, locale } = useApp()
  const [q, setQ] = useState('')
  const [list, setList] = useState<Club[] | null>(null)
  const [total, setTotal] = useState(0)
  const [more, setMore] = useState(false)
  const fetchPage = (offset: number) => {
    const n = q.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    const h = n ? HOBBY_IDS.filter(id => hobbyName(id, locale).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(n)).join(',') : ''
    return api<{ clubs: Club[]; total: number }>(`clubs/open?q=${encodeURIComponent(q.trim())}&h=${encodeURIComponent(h)}&offset=${offset}`)
  }
  useEffect(() => {
    let alive = true
    const id = setTimeout(() => { fetchPage(0).then(r => { if (alive) { setList(r.clubs); setTotal(r.total) } }).catch(() => { if (alive) setList([]) }) }, 250)
    return () => { alive = false; clearTimeout(id) }
  }, [q])
  const next = async () => { if (!list || more) return; setMore(true); try { const r = await fetchPage(list.length); setList(l => [...(l ?? []), ...r.clubs]); setTotal(r.total) } catch {} setMore(false) }
  const skip = (c: Club) => { onSkip(c); setList(l => l && l.filter(x => x.id !== c.id)); setTotal(n => Math.max(0, n - 1)) }
  return (
    <section aria-label={t('clubsOpen')}>
      <div className="crow"><button type="button" className="ghost" onClick={onBack}>{t('clubsSearchBack')}</button></div>
      <input type="search" autoFocus className="csearch" value={q} maxLength={60} placeholder={t('clubsSearchPh')} aria-label={t('clubsSearchPh')} onChange={e => setQ(e.target.value)} />
      {list === null && <p className="muted" role="status">{t('loading')}</p>}
      {list && !list.length && <p className="muted" role="status">{t('clubsSearchNone')}</p>}
      {list?.map(c => <OpenItem key={c.id} c={c} busy={busy} onJoin={onJoin} onSkip={skip} />)}
      {list && list.length < total && <button type="button" className="ghost" disabled={more} onClick={next}>{t('clubsSearchMore')}</button>}
    </section>
  )
}

function ClubList() {
  const { t, locale, me } = useApp()
  const [data, setData] = useState<{ clubs: Club[]; requests: Club[]; offers: Club[]; invitations: Club[]; open: Club[]; openTotal: number } | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [names, setNames] = useState<Map<string, Profile>>(new Map())
  const [news, setNews] = useState<Record<string, number>>({})
  const [chatAt, setChatAt] = useState<Record<string, number>>({})
  const [searching, setSearching] = useState(false)
  const [chatClub, setChatClub] = useState<Club | null>(null)
  const lastAct = (c: Club) => Math.max(chatAt[c.id] ?? 0, c.lastProp ?? 0, c.joinedAt ?? 0)
  const load = () => api<any>('clubs').then((x: any) => { for (const k of x.clubs as Club[]) if (!storage.get('cseen:' + k.id)) storage.set('cseen:' + k.id, String(Date.now())); setData(x); const dids = [...new Set((x.invitations as Club[]).map(c => c.invitedBy ?? '').filter(Boolean))]; if (dids.length) profilesFor(dids).then(setNames).catch(() => {}) }).catch(() => setErr(t('clubErr')))
  useEffect(() => { void load(); void syncClubChats(me.did, name => t('clubHello', { name })) }, [])
  useEffect(() => {
    if (!data || !dm.isConnected(me.did)) return
    let alive = true
    const pull = async () => { const out: Record<string, number> = {}, at: Record<string, number> = {}; for (const c of data.clubs.filter(x => x.convoId && x.status === 'active').slice(0, 20)) { const i = await dm.convoInfo(c.convoId!); if (i.unread > 0) out[c.id] = i.unread; if (i.at) at[c.id] = i.at } if (alive) { setNews(out); setChatAt(at) } }
    void pull()
    const iv = setInterval(() => { if (!document.hidden) void pull() }, 20000)
    const onRead = (e: Event) => { const id = (e as CustomEvent).detail; const club = data.clubs.find(x => x.convoId === id); if (club) setNews(n => { if (!n[club.id]) return n; const { [club.id]: _x, ...rest } = n; return rest }) }
    addEventListener('mutual-dm-read', onRead)
    return () => { alive = false; clearInterval(iv); removeEventListener('mutual-dm-read', onRead) }
  }, [data])
  const act = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setErr(''); try { await f() } catch (e) { setErr(t(apiErr(e))) } finally { setBusy(false) } }
  const join = (c: Club) => act(async () => { await api(`clubs/${c.id}/join`, 'POST'); location.hash = '#/clubs/' + c.id })
  const skip = (c: Club) => act(async () => { await api(`clubs/${c.id}/decline`, 'POST'); await load() })
  const accept = (c: Club) => act(async () => { const r = await api<{ member: boolean }>(`clubs/${c.id}/invitation`, 'POST', { action: 'accept' }); if (r.member) location.hash = '#/clubs/' + c.id; else await load() })
  const refuse = (c: Club) => act(async () => { await api(`clubs/${c.id}/invitation`, 'POST', { action: 'decline' }); await load() })
  return (
    <main className="clubs">
      <div className="chead"><h1>{t('tabClubs')}</h1><a className="btn primary cnew" href="#/clubs/new"><Icon name="plus" />{t('clubNew')}</a></div>
      {!searching && <p className="muted">{t('clubsIntro')}</p>}
      {data && !data.clubs.some(c => c.status === 'active') && <p className="cnote info">{t('clubsReq')}</p>}
      {err && <p className="error notice" role="alert">{err}</p>}
      {!!data?.invitations.length && <><h2>{t('clubsInvites')}</h2>{data.invitations.map(c => <div key={c.id} className="cdecide"><ClubCard c={c} plain extra={t('clubInvitedYou', { who: who(names, c.invitedBy) })} /><div className="crow"><button type="button" className="ghost" disabled={busy} onClick={() => refuse(c)}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => accept(c)}>{t('clubAccept')}</button></div></div>)}</>}
      {!!data?.offers.length && <><h2>{t('clubsOffers')}</h2>{data.offers.map(c => <ClubCard key={c.id} c={c} extra={t('clubOfferTime', { date: fmtDate(c.expiresAt ?? 0, locale) })} />)}</>}
      {!searching && <h2>{t('clubsMine')}</h2>}
      {!searching && data && !data.clubs.length && <p className="muted">{t('clubsNone')}</p>}
      {!searching && data && [...data.clubs].sort((a, b) => lastAct(b) - lastAct(a)).map(c => <ClubCard key={c.id} c={c} onChat={() => { storage.set('cseen:' + c.id, String(Date.now())); setChatClub(c) }} fresh={news[c.id]} activity={(c.pending ?? 0) > 0 || (c.lastProp ?? 0) > (Number(storage.get('cseen:' + c.id)) || 0)} />)}
      {!!data?.requests.length && <><h2>{t('clubsPending')}</h2>{data.requests.map(c => <ClubCard key={c.id} c={c} plain />)}</>}
      {!!data?.open.length && !searching && <><h2>{t('clubsOpen')}</h2><p className="muted small">{t('clubsOpenIntro')}</p>{data.open.map(c => <OpenItem key={c.id} c={c} busy={busy} onJoin={join} onSkip={skip} />)}{(data.openTotal ?? 0) > data.open.length && <button type="button" className="ghost" onClick={() => setSearching(true)}>{t('clubsOpenAll')}</button>}</>}
      {chatClub?.convoId && <DmSheet did="" name={chatClub.name} group={chatClub.convoId} pin={chatClub.pin} canPin={chatClub.mod === me.did} onPin={async x => { await api(`clubs/${chatClub.id}/pin`, 'PUT', { text: x }); setChatClub({ ...chatClub, pin: x ?? '' }); void load() }} onClose={() => setChatClub(null)} />}
      {searching && <OpenSearch busy={busy} onJoin={join} onSkip={skip} onBack={() => setSearching(false)} />}
    </main>
  )
}

let syncing = false
export async function syncClubChats(meDid: string, hello?: (name: string) => string) {
  if (syncing) return
  syncing = true
  try {
    if (!dm.isConnected(meDid)) return
    const list = await api<{ clubs: Club[] }>('clubs')
    for (const c of list.clubs) {
      if (c.role !== 'mod' || !c.convoId || c.status !== 'active') continue
      if (hello) { const first = await dm.messages(c.convoId, meDid).catch(() => null); if (first && !first.length) await dm.sendTo(c.convoId, hello(c.name)).catch(() => {}) }
      const d = await api<Detail>('clubs/' + c.id)
      const inChat = await dm.groupMembers(c.convoId)
      if (!inChat) continue
      const missing = d.members.map(m => m.did).filter(x => x !== meDid && !inChat.includes(x)).slice(0, 10)
      if (!missing.length) continue
      const r = await dm.groupAdd(c.convoId, missing)
      if (!r.ok) for (const x of missing) await dm.groupAdd(c.convoId, [x])
    }
  } catch {} finally { syncing = false }
}

function ClubCard({ c, extra, plain, fresh, activity, onChat }: { c: Club; extra?: string; plain?: boolean; fresh?: number; activity?: boolean; onChat?: () => void }) {
  const { t } = useApp()
  const body = <>
    <span className="cmasc" aria-hidden="true"><MoodArt id={c.mascot} /></span>
    <span className="cbody"><b>{c.name}{activity && <span className="cnewtag">{t('clubNews')}</span>}</b><Tags c={c} /><span className="muted small">{extra ?? (c.members != null ? t('clubMembersN', { n: c.members }) : '')}{c.status === 'suspended' ? ' · ' + t('clubSuspended') : ''}</span></span>
  </>
  if (onChat && c.convoId && c.status === 'active') return (
    <div className="ccard direct">
      <button type="button" className="cmain" aria-haspopup="dialog" onClick={onChat}>{body}</button>
      <a className="cinfo" href={'#/clubs/' + c.id} aria-label={t('clubInfo')} title={t('clubInfo')}><svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 7.6h.01" /></svg></a>
      <button type="button" className={`cenvbtn${fresh ? ' hasnew' : ''}`} onClick={onChat} aria-label={fresh ? `${t('clubChat')}. ${t('clubChatNew', { n: fresh })}` : t('clubChat')}><span className={`cenv${fresh ? ' hasnew' : ''}`}><Icon name="mail" />{!!fresh && <i className="cnt" aria-hidden="true">{fresh > 9 ? '9+' : fresh}</i>}</span></button>
    </div>
  )
  const inner = <>{body}{!!fresh && <span className="cenv hasnew" role="img" aria-label={t('clubChatNew', { n: fresh })}><Icon name="mail" /><i className="cnt" aria-hidden="true">{fresh > 9 ? '9+' : fresh}</i></span>}</>
  return plain ? <div className="ccard">{inner}</div> : <a className="ccard" href={'#/clubs/' + c.id}>{inner}</a>
}

function ClubCreate() {
  const { t, me, locale } = useApp()
  const [f, setF] = useState({ name: '', hobby: CLUB_GENERAL, mode: 'presencial' as 'presencial' | 'virtual', city: '', mascot: 'sol' as MoodId })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const conn = dm.isConnected(me.did)
  const hobbies = [CLUB_GENERAL, ...[...HOBBY_IDS].sort((a, b) => hobbyName(a, locale).localeCompare(hobbyName(b, locale), locale))]
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setErr('')
    try {
      const own = await api<{ clubs: Club[] }>('clubs').then(x => x.clubs.filter(c => c.mod === me.did).length).catch(() => 0)
      if (own >= 5) { setErr(t(apiErr(new ApiError('club_limit')))); return }
      const g = await dm.groupCreate(f.name.trim())
      if (!g.ok || !g.id) { setErr(t(chatErr(g.error))); return }
      let r: { id: string }
      try { r = await api<{ id: string }>('clubs', 'POST', { ...f, name: f.name.trim(), city: f.mode === 'presencial' ? f.city.trim() || null : null, convoId: g.id }) } catch (e3) { await dm.groupLeave(g.id).catch(() => {}); throw e3 }
      await dm.sendTo(g.id, t('clubHello', { name: f.name.trim() })).catch(() => {})
      location.hash = '#/clubs/' + r.id
    } catch (e2) { setErr(t(apiErr(e2))) } finally { setBusy(false) }
  }
  return (
    <main className="clubs">
      <a className="cback" href="#/clubs">‹ {t('tabClubs')}</a>
      <h1>{t('clubNew')}</h1>
      {!conn && <NeedDm />}
      <form className="cform" onSubmit={submit}>
        <label>{t('clubName')}<input required minLength={3} maxLength={50} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
        <label>{t('clubHobby')}<select value={f.hobby} onChange={e => setF({ ...f, hobby: e.target.value })}>{hobbies.map(h => <option key={h} value={h}>{h === CLUB_GENERAL ? t('clubGeneral') : hobbyName(h, locale)}</option>)}</select></label>
        <fieldset><legend>{t('clubMode')}</legend><div className="cseg">{(['presencial', 'virtual'] as const).map(m => <button key={m} type="button" aria-pressed={f.mode === m} className={f.mode === m ? 'on' : ''} onClick={() => setF({ ...f, mode: m })}>{t(m)}</button>)}</div></fieldset>
        {f.mode === 'presencial' && <label>{t('clubCity')}<input maxLength={40} value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></label>}
        <fieldset><legend>{t('clubMascot')}</legend><div className="cmascots">{MOOD_IDS.map(m => <button key={m} type="button" aria-label={t(`mood_${m}` as Key)} aria-pressed={f.mascot === m} className={f.mascot === m ? 'on' : ''} onClick={() => setF({ ...f, mascot: m })}><MoodArt id={m} /></button>)}</div></fieldset>
        <p className="muted small">{t('clubCreateHint')}</p>
        <p className="muted small">{t('clubNote')}</p>
        {err && <p className="error notice" role="alert">{err}</p>}
        <button className="primary big" disabled={busy || !conn || f.name.trim().length < 3}>{t('clubNew')}</button>
      </form>
    </main>
  )
}

function ClubDetail({ id }: { id: string }) {
  const { t, me, locale } = useApp()
  const [d, setD] = useState<Detail | null>(null)
  const [names, setNames] = useState<Map<string, Profile>>(new Map())
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [extra, setExtra] = useState<string[]>([])
  const [prop, setProp] = useState<{ title: string; day: string } | null>(null)
  const [rep, setRep] = useState<{ reason: string; detail: string } | null>(null)
  const [modT, setModT] = useState<{ did: string; name: string } | null>(null)
  const [chat, setChat] = useState(false)
  const [mut, setMut] = useState<{ did: string }[] | null>(null)
  const [sent, setSent] = useState<string[]>([])
  const [inv, setInv] = useState(false)
  const [unread, setUnread] = useState(0)
  const conn = dm.isConnected(me.did)
  const load = async () => {
    try {
      const x = await api<Detail>('clubs/' + id)
      setD(x)
      storage.set('cseen:' + id, String(Date.now()))
      const dids = [...new Set([...x.members.map(m => m.did), ...x.requests.flatMap(r => [r.did, r.invitedBy ?? '']), ...x.props.map(p => p.did)].filter(Boolean))]
      profilesFor(dids).then(setNames).catch(() => {})
      if (x.mod && x.club.convoId && dm.isConnected(me.did)) {
        const inChat = await dm.groupMembers(x.club.convoId)
        if (inChat) {
          setExtra(inChat.filter(did => did !== me.did && !x.members.some(m => m.did === did)))
          const missing = x.members.map(m => m.did).filter(did => did !== me.did && !inChat.includes(did)).slice(0, 10)
          if (missing.length) { const r = await dm.groupAdd(x.club.convoId, missing); if (!r.ok) for (const did of missing) await dm.groupAdd(x.club.convoId, [did]) }
        }
      }
    } catch (e) { setErr(t(e instanceof ApiError && e.code === 'not_found' ? 'clubNotFound' : 'clubErr')) }
  }
  useEffect(() => { void load() }, [id])
  const [prof, setProf] = useState<string | null>(null)
  const convo = d?.club.convoId ?? null
  useEffect(() => {
    if (!convo || chat || !conn) { setUnread(0); return }
    let alive = true
    const pull = () => { if (!document.hidden) void dm.convoUnread(convo).then(n => { if (alive) setUnread(n) }) }
    pull()
    const iv = setInterval(pull, 20000)
    return () => { alive = false; clearInterval(iv) }
  }, [convo, chat, conn])
  const run = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setErr(''); setMsg(''); try { await f() } catch (e) { setErr(t(apiErr(e))) } finally { setBusy(false) } }
  if (!d) return <main className="clubs"><a className="cback" href="#/clubs">‹ {t('tabClubs')}</a>{err && <p className="error notice" role="alert">{err}</p>}</main>
  const c = d.club
  const active = c.status === 'active'
  const inviteUrl = async () => { const { code } = await api<{ code: string }>(`clubs/${c.id}/invite`, 'POST'); return `${location.origin}/c/${code}` }
  const openInvite = () => { setInv(true); setMsg(''); setErr(''); if (!mut) void showMutuals() }
  const inviteBsky = () => run(async () => {
    const url = await inviteUrl()
    try { const { publishLink } = await import('./share.ts'); await publishLink(t('clubInviteText', { name: c.name }), url, locale, { title: 'CLUBS · Mutual', description: c.name, thumb: '/og-clubs.png' }); setMsg(t('clubInvBskyDone')) } catch { setErr(t('clubInvBskyErr')) }
  })
  const inviteSystem = () => run(async () => {
    const url = await inviteUrl()
    const text = t('clubInviteText', { name: c.name })
    try { if (navigator.share) { await navigator.share({ title: c.name, text, url }); return } } catch { return }
    try { await navigator.clipboard.writeText(`${text}: ${url}`) } catch {}
    setMsg(t('clubInviteCopied'))
  })
  const admit = (did: string) => run(async () => {
    if (!c.convoId) { setErr(t('clubErr')); return }
    const r = await dm.groupAdd(c.convoId, [did])
    if (!r.ok) { setErr(t(chatErr(r.error))); return }
    await api(`clubs/${c.id}/requests`, 'POST', { did, action: 'admit' }); await load()
  })
  const reject = (did: string) => run(async () => { await api(`clubs/${c.id}/requests`, 'POST', { did, action: 'reject' }); await load() })
  const kick = (did: string) => { if (!confirm(t('clubKickConfirm'))) return; void run(async () => { if (c.convoId) await dm.groupRemove(c.convoId, [did]); await api(`clubs/${c.id}/kick`, 'POST', { did }); await load() }) }
  const leave = () => { if (!confirm(t('clubLeaveConfirm'))) return; void run(async () => { if (c.convoId && conn) await dm.groupLeave(c.convoId); await api(`clubs/${c.id}/leave`, 'POST'); location.hash = '#/clubs' }) }
  const close = () => { if (!confirm(t('clubCloseConfirm'))) return; void run(async () => { if (c.convoId && conn) await dm.groupLock(c.convoId); await api('clubs/' + c.id, 'DELETE'); location.hash = '#/clubs' }) }
  const sync = () => run(async () => { if (!c.convoId) return; const r = await dm.groupRemove(c.convoId, extra); if (!r.ok) { setErr(t(chatErr(r.error))); return } setExtra([]) })
  const accept = () => run(async () => {
    const g = await dm.groupCreate(c.name)
    if (!g.ok || !g.id) { setErr(t(chatErr(g.error))); return }
    const others = d.members.map(m => m.did).filter(x => x !== me.did)
    if (others.length) { const all = await dm.groupAdd(g.id, others); if (!all.ok) for (const o of others) await dm.groupAdd(g.id, [o]) }
    await api(`clubs/${c.id}/succession`, 'POST', { action: 'accept', convoId: g.id })
    await dm.sendTo(g.id, t('clubHello', { name: c.name })).catch(() => {})
    await load()
  })
  const decline = () => run(async () => { await api(`clubs/${c.id}/succession`, 'POST', { action: 'reject' }); location.hash = '#/clubs' })
  const addProp = (e: FormEvent) => { e.preventDefault(); if (!prop) return; void run(async () => { await api(`clubs/${c.id}/props`, 'POST', { title: prop.title.trim(), day: prop.day || null }); setProp(null); await load() }) }
  const propAct = (pid: string, action: 'go' | 'nogo' | 'delete') => run(async () => { await api(`clubs/${c.id}/props/${pid}`, 'POST', { action }); await load() })
  const toggleOpen = () => run(async () => { await api(`clubs/${c.id}/open`, 'POST', { open: !c.open }); await load() })
  const showMutuals = async () => run(async () => { const l = await api<{ did: string }[]>('matches'); const dids = l.map(m => String(m.did)).filter(did => !d.members.some(x => x.did === did)); setMut(dids.map(did => ({ did }))); profilesFor(dids).then(p => setNames(prev => new Map([...prev, ...p]))).catch(() => {}) })
  const inviteMutual = (did: string) => run(async () => { await api(`clubs/${c.id}/invite-to`, 'POST', { did }); setSent(x => [...x, did]); setMsg(t('clubInviteSent')) })
  const report = () => run(async () => { if (!rep) return; await api(`clubs/${c.id}/report`, 'POST', rep.reason === 'otro' ? rep : { reason: rep.reason }); setRep(null); setMsg(t('reported')) })
  return (
    <main className="clubs">
      <a className="cback" href="#/clubs">‹ {t('tabClubs')}</a>
      <div className="chero">
        <span className="cmasc big" aria-hidden="true"><MoodArt id={c.mascot} /></span>
        <div><h1>{c.name}</h1><Tags c={c} /><span className="muted small">{t('clubMembersN', { n: d.members.length })} · {t('clubModBy', { who: who(names, c.mod) })}</span></div>
      </div>
      {c.status === 'suspended' && <p className="error notice" role="status">{t('clubSuspended')}{(c as any).suspension ? ' ' + t('suspClub', { reason: (c as any).suspension.reason || t('suspNoReason'), date: fmtDate((c as any).suspension.at, locale) }) : ''}</p>}
      {modT && <ModerationSheet did={modT.did} name={modT.name} onClose={() => setModT(null)} />}
      {c.status === 'succession' && !d.offer && <p className="cnote warn">{t('clubSuccessionWait')}</p>}
      {d.offer && (
        <section className="coffer" aria-labelledby="coffer">
          <h2 id="coffer">{t('clubOfferTitle', { name: c.name })}</h2>
          <p>{t('clubOfferWhy')}</p>
          <p className="cpill">{t('clubOfferTime', { date: new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Madrid', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(d.offer.expiresAt) })}</p>
          <p className="small">{t('clubOfferDuties')}</p>
          {!conn && <NeedDm />}
          <div className="crow"><button type="button" className="ghost" disabled={busy} onClick={decline}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy || !conn} onClick={accept}>{t('clubAccept')}</button></div>
          <p className="muted small">{t('clubOfferNext')}</p>
        </section>
      )}
      {active && <div className="crow">
        <button type="button" className="primary" disabled={busy} aria-expanded={inv} onClick={() => inv ? setInv(false) : openInvite()}><Icon name="link" />{t('clubInvite')}</button>
        {c.convoId && <button type="button" className={`btn bskybtn cchat${unread > 0 ? ' hasnew' : ''}`} aria-haspopup="dialog" aria-label={unread > 0 ? `${t('clubChat')}. ${t('clubChatNew', { n: unread })}` : undefined} onClick={() => setChat(true)}><span className="cenv"><Icon name="mail" />{unread > 0 && <i className="cnt" aria-hidden="true">{unread > 9 ? '9+' : unread}</i>}</span>{t('clubChat')}</button>}
      </div>}
      {active && inv && <section className="cinvpanel" aria-label={t('clubInviteTitle')}>
        <div className="shrow">
          <button type="button" className="btn bskybtn" disabled={busy || !conn} aria-label={t('clubInvBsky')} title={t('clubInvBsky')} onClick={inviteBsky}><BskyMark /></button>
          <button type="button" className="btn" disabled={busy} aria-label={typeof navigator !== 'undefined' && 'share' in navigator ? t('clubInvSystem') : t('clubInvCopy')} title={typeof navigator !== 'undefined' && 'share' in navigator ? t('clubInvSystem') : t('clubInvCopy')} onClick={inviteSystem}><svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3" /><path d="m7.5 7.5 4.5-4.5 4.5 4.5" /><path d="M6 11H5.5A1.5 1.5 0 0 0 4 12.5v7A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H18" /></svg></button>
          <button type="button" className="ghost xbtn" onClick={() => setInv(false)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>
        </div>
        {!conn && <NeedDm text="clubInvNeedConn" />}
        {!mut && <p className="muted" role="status">{t('loading')}</p>}
        {mut && !mut.length && <p className="muted">{t('clubInviteMutualNone')}</p>}
        {mut?.map(m => <div key={m.did} className="creq"><span><button type="button" className="nick" onClick={() => setProf(m.did)}><b>{who(names, m.did)}</b></button></span><button type="button" className={sent.includes(m.did) ? 'ghost' : 'primary'} disabled={busy || sent.includes(m.did)} onClick={() => inviteMutual(m.did)}>{sent.includes(m.did) ? t('clubInvited') : t('clubInvite')}</button></div>)}
      </section>}
      {chat && c.convoId && <DmSheet did="" name={c.name} group={c.convoId} pin={c.pin} canPin={!!d.mod} onPin={async x => { await api(`clubs/${c.id}/pin`, 'PUT', { text: x }); await load() }} onClose={() => setChat(false)} />}
      {prof && <ProfileSheet card={{ did: prof, profile: names.get(prof) }} onClose={() => setProf(null)} />}
      <p className="muted small">{t(c.open ? 'clubNoteOpen' : 'clubNote')}</p>
      {d.mod && <label className="copen"><input type="checkbox" checked={!!c.open} disabled={busy} onChange={toggleOpen} /> {t('clubOpenToggle')}</label>}
      {msg && <p className="cnote ok" role="status">{msg}</p>}
      {err && <p className="error notice" role="alert">{err}</p>}
      {d.mod && !conn && <NeedDm />}
      {d.mod && !!extra.length && <div className="cnote warn"><p>{t('clubSync', { n: extra.length })}</p><button type="button" className="primary" disabled={busy} onClick={sync}>{t('clubSyncGo')}</button></div>}
      {d.mod && !!d.requests.length && (
        <section className="creqs" aria-labelledby="creqs">
          <h2 id="creqs">{t('clubRequests')}</h2>
          {d.requests.map(r => (
            <div key={r.did} className="creq">
              <span><button type="button" className="nick" onClick={() => setProf(r.did)}><b>{who(names, r.did)}</b></button>{r.invitedBy && <span className="muted small">{t('clubInvitedBy', { who: who(names, r.invitedBy) })}</span>}</span>
              <button type="button" className="ghost" disabled={busy} onClick={() => reject(r.did)}>{t('clubReject')}</button>
              <button type="button" className="primary" disabled={busy || !conn} onClick={() => admit(r.did)}>{t('clubAdmit')}</button>
            </div>
          ))}
        </section>
      )}
      <section aria-labelledby="cprops">
        <div className="chead"><h2 id="cprops">{t('clubProps')}</h2>{active && !prop && <button type="button" className="ghost" onClick={() => setProp({ title: '', day: '' })}>{t('clubPropose')}</button>}</div>
        {prop && <form className="cform" onSubmit={addProp}>
          <label>{t('clubPropTitle')}<input required minLength={3} maxLength={80} value={prop.title} onChange={e => setProp({ ...prop, title: e.target.value })} /></label>
          <label>{t('clubPropDay')}<input type="date" value={prop.day} onChange={e => setProp({ ...prop, day: e.target.value })} /></label>
          <div className="crow"><button type="button" className="ghost" onClick={() => setProp(null)}>{t('cancel')}</button><button className="primary" disabled={busy || prop.title.trim().length < 3}>{t('clubPropose')}</button></div>
        </form>}
        {!d.props.length && <p className="muted">{t('clubPropNone')}</p>}
        {d.props.map(p => (
          <article key={p.id} className="cprop">
            {p.day && <span className="cday">{new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(p.day + 'T12:00:00Z'))}</span>}
            <b>{p.title}</b>
            <span className="muted small">{t('clubPropBy', { who: who(names, p.did) })} · {t('clubGoingN', { n: p.going })}</span>
            <div className="crow">
              {active && <button type="button" className={p.mine ? 'primary' : 'ghost'} aria-pressed={p.mine} disabled={busy} onClick={() => propAct(p.id, p.mine ? 'nogo' : 'go')}>{p.mine ? t('clubGoing') : t('clubGo')}</button>}
              {(p.did === me.did || d.mod) && <button type="button" className="ghost" disabled={busy} onClick={() => propAct(p.id, 'delete')}>{t('clubPropDelete')}</button>}
            </div>
          </article>
        ))}
        <p className="muted small">{t('clubPropsNote')}</p>
      </section>
      <section aria-labelledby="cmem">
        <h2 id="cmem">{t('clubMembers')}</h2>
        <ul className="cmembers">{d.members.map(m => (
          <li key={m.did}><button type="button" className="nick" onClick={() => setProf(m.did)}>{who(names, m.did)}</button>{m.did === c.mod && <span className="cmodtag">{t('clubModerator')}</span>}{m.did !== me.did && <button type="button" className="ghost small cmflag" aria-label={t('modMsgAct')} title={t('modMsgAct')} onClick={() => setModT({ did: m.did, name: who(names, m.did) })}><Icon name="flag" /></button>}{d.mod && m.did !== me.did && <button type="button" className="ghost small" disabled={busy} onClick={() => kick(m.did)}>{t('clubKick')}</button>}</li>
        ))}</ul>
      </section>
      {rep ? (
        <section className="cform" aria-labelledby="crep">
          <h2 id="crep">{t('clubReport')}</h2>
          <label>{t('reason')}<select value={rep.reason} onChange={e => setRep({ ...rep, reason: e.target.value })}>{REASONS.map(r => <option key={r} value={r}>{t(r as Key)}</option>)}</select></label>
          {rep.reason === 'otro' && <label>{t('reportDetail')}<textarea rows={4} maxLength={500} value={rep.detail} onChange={e => setRep({ ...rep, detail: e.target.value })} /></label>}
          <div className="crow"><button type="button" className="ghost" onClick={() => setRep(null)}>{t('cancel')}</button><button type="button" className="primary" disabled={busy || (rep.reason === 'otro' && rep.detail.trim().length < 3)} onClick={report}>{t('send')}</button></div>
        </section>
      ) : (
        <div className="clinks">
          <button type="button" className="linkbtn" onClick={() => setRep({ reason: 'acoso', detail: '' })}>{t('clubReport')}</button>
          <button type="button" className="linkbtn" disabled={busy} onClick={leave}>{t('clubLeave')}</button>
          {d.mod && <button type="button" className="linkbtn danger" disabled={busy} onClick={close}>{t('clubClose')}</button>}
        </div>
      )}
    </main>
  )
}

export function ClubInvite({ code }: { code: string }) {
  const { t, me } = useApp()
  const [info, setInfo] = useState<{ name: string; hobby: string; mode: 'presencial' | 'virtual'; city: string | null; mascot: MoodId; inviter: string; full: boolean; open?: boolean } | null | undefined>(undefined)
  const [inviter, setInviter] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => {
    api<any>('invite/' + encodeURIComponent(code)).then(x => { setInfo(x); profilesFor([x.inviter]).then(p => setInviter(p.get(x.inviter)?.handle ? '@' + p.get(x.inviter)!.handle : '')).catch(() => {}) }).catch(() => { storage.remove('clubInvite'); setInfo(null) })
  }, [code])
  const ask = async () => {
    if (!me) { storage.set('clubInvite', code); location.hash = '#/'; return }
    if (!me.profile) { storage.set('clubInvite', code); location.hash = '#/'; return }
    setBusy(true); setErr('')
    try {
      const r = await api<{ member: boolean; id: string }>(`invite/${encodeURIComponent(code)}/request`, 'POST')
      storage.remove('clubInvite')
      if (r.member) { location.hash = '#/clubs/' + r.id; return }
      setMsg(t('inviteSent'))
    } catch (e) { setErr(t(apiErr(e))) } finally { setBusy(false) }
  }
  if (info === undefined) return <main className="clubs invite" />
  if (!info) return <main className="clubs invite"><p className="error notice" role="alert">{t('inviteInvalid')}</p><a className="btn ghost" href="#/">{t('back')}</a></main>
  return (
    <main className="clubs invite">
      <div className="cinvite">
        <span className="cmasc big" aria-hidden="true"><MoodArt id={info.mascot} /></span>
        {inviter && <span className="muted">{t('inviteBy', { who: inviter })}</span>}
        <h1>{info.name}</h1>
        <span className="ctags"><Tags c={info} /><span className="ctag priv">{t(info.open ? 'inviteOpen' : 'invitePrivate')}</span></span>
      </div>
      <h2>{t('inviteHow')}</h2>
      <ol className="csteps"><li>{t('inviteStep1')}</li><li>{t('inviteStep2')}</li><li>{t(info.open ? 'inviteStep3Open' : 'inviteStep3')}</li></ol>
      <p className="muted small">{t(info.open ? 'clubNoteOpen' : 'clubNote')}</p>
      {info.full && <p className="cnote warn">{t('clubErrFull')}</p>}
      {me && !me.profile && <p className="cnote warn">{t('inviteNoProfile')}</p>}
      {msg ? <p className="cnote ok" role="status">{msg}</p> : <button type="button" className="primary big" disabled={busy || info.full} onClick={ask}>{me?.profile ? t(info.open ? 'clubOpenJoin' : 'inviteGo') : t(info.open ? 'inviteLoginOpen' : 'inviteLogin')}</button>}
      {err && <p className="error notice" role="alert">{err}</p>}
    </main>
  )
}
