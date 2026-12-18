import { useEffect, useState, type FormEvent } from 'react'
import { api, fmtDate, Icon, profilesFor, storage, useApp, type Profile } from './app.tsx'
import { MoodArt } from './moods.tsx'
import { MOOD_IDS, type MoodId } from '../../../packages/core/moods.ts'
import { HOBBY_IDS } from '../../../packages/core/hobbies.ts'
import { CLUB_GENERAL } from '../../../packages/core/clubs.ts'
import { hobbyName, type Key } from '../../../packages/i18n/index.ts'
import * as dm from './dm.ts'
import { DmSheet } from './views.tsx'

interface Club { id: string; name: string; hobby: string; mode: 'presencial' | 'virtual'; city: string | null; mascot: MoodId; mod: string; convoId: string | null; status: string; open?: boolean; role?: string; members?: number; expiresAt?: number; invitedBy?: string }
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

function NeedDm() {
  const { t, me } = useApp()
  return <div className="cnote warn"><p>{t('clubNeedDm')}</p><button type="button" className="primary" onClick={() => dm.startConnect(me.did)}>{t('clubConnect')}</button></div>
}

export function Clubs({ sub }: { sub: string }) {
  if (sub === 'new') return <ClubCreate />
  if (sub) return <ClubDetail id={sub} />
  return <ClubList />
}

function ClubList() {
  const { t, locale, me } = useApp()
  const [data, setData] = useState<{ clubs: Club[]; requests: Club[]; offers: Club[]; invitations: Club[]; open: Club[] } | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [names, setNames] = useState<Map<string, Profile>>(new Map())
  const load = () => api<any>('clubs').then((x: any) => { setData(x); const dids = [...new Set((x.invitations as Club[]).map(c => c.invitedBy ?? '').filter(Boolean))]; if (dids.length) profilesFor(dids).then(setNames).catch(() => {}) }).catch(() => setErr(t('clubErr')))
  useEffect(() => { void load(); void syncClubChats(me.did) }, [])
  const act = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setErr(''); try { await f() } catch (e) { setErr(t(apiErr(e))) } finally { setBusy(false) } }
  const join = (c: Club) => act(async () => { await api(`clubs/${c.id}/join`, 'POST'); location.hash = '#/clubs/' + c.id })
  const skip = (c: Club) => act(async () => { await api(`clubs/${c.id}/decline`, 'POST'); await load() })
  const accept = (c: Club) => act(async () => { const r = await api<{ member: boolean }>(`clubs/${c.id}/invitation`, 'POST', { action: 'accept' }); if (r.member) location.hash = '#/clubs/' + c.id; else await load() })
  const refuse = (c: Club) => act(async () => { await api(`clubs/${c.id}/invitation`, 'POST', { action: 'decline' }); await load() })
  return (
    <main className="clubs">
      <div className="chead"><h1>{t('tabClubs')}</h1><a className="btn primary cnew" href="#/clubs/new"><Icon name="plus" />{t('clubNew')}</a></div>
      <p className="muted">{t('clubsIntro')}</p>
      {data && !data.clubs.some(c => c.status === 'active') && <p className="cnote info">{t('clubsReq')}</p>}
      {err && <p className="error notice" role="alert">{err}</p>}
      {!!data?.invitations.length && <><h2>{t('clubsInvites')}</h2>{data.invitations.map(c => <div key={c.id} className="cdecide"><ClubCard c={c} plain extra={t('clubInvitedYou', { who: who(names, c.invitedBy) })} /><div className="crow"><button type="button" className="ghost" disabled={busy} onClick={() => refuse(c)}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => accept(c)}>{t('clubAccept')}</button></div></div>)}</>}
      {!!data?.offers.length && <><h2>{t('clubsOffers')}</h2>{data.offers.map(c => <ClubCard key={c.id} c={c} extra={t('clubOfferTime', { date: fmtDate(c.expiresAt ?? 0, locale) })} />)}</>}
      <h2>{t('clubsMine')}</h2>
      {data && !data.clubs.length && <p className="muted">{t('clubsNone')}</p>}
      {data?.clubs.map(c => <ClubCard key={c.id} c={c} />)}
      {!!data?.requests.length && <><h2>{t('clubsPending')}</h2>{data.requests.map(c => <ClubCard key={c.id} c={c} plain />)}</>}
      {!!data?.open.length && <><h2>{t('clubsOpen')}</h2><p className="muted small">{t('clubsOpenIntro')}</p>{data.open.map(c => <div key={c.id} className="cdecide"><ClubCard c={c} plain /><div className="crow"><button type="button" className="ghost" disabled={busy} onClick={() => skip(c)}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => join(c)}>{t('clubOpenJoin')}</button></div></div>)}</>}
    </main>
  )
}

export async function syncClubChats(meDid: string) {
  try {
    if (!dm.isConnected(meDid)) return
    const list = await api<{ clubs: Club[] }>('clubs')
    for (const c of list.clubs) {
      if (c.role !== 'mod' || !c.convoId || c.status !== 'active') continue
      const d = await api<Detail>('clubs/' + c.id)
      const inChat = await dm.groupMembers(c.convoId)
      if (!inChat) continue
      const missing = d.members.map(m => m.did).filter(x => x !== meDid && !inChat.includes(x)).slice(0, 10)
      if (!missing.length) continue
      const r = await dm.groupAdd(c.convoId, missing)
      if (!r.ok) for (const x of missing) await dm.groupAdd(c.convoId, [x])
    }
  } catch {}
}

function ClubCard({ c, extra, plain }: { c: Club; extra?: string; plain?: boolean }) {
  const { t } = useApp()
  const inner = <>
    <span className="cmasc" aria-hidden="true"><MoodArt id={c.mascot} /></span>
    <span className="cbody"><b>{c.name}</b><Tags c={c} /><span className="muted small">{extra ?? (c.members != null ? t('clubMembersN', { n: c.members }) : '')}{c.status === 'suspended' ? ' · ' + t('clubSuspended') : ''}</span></span>
  </>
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
      const g = await dm.groupCreate(f.name.trim())
      if (!g.ok || !g.id) { setErr(t(chatErr(g.error))); return }
      const r = await api<{ id: string }>('clubs', 'POST', { ...f, name: f.name.trim(), city: f.city.trim() || null, convoId: g.id })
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
        <label>{t('clubCity')}<input maxLength={40} value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></label>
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
  const [chat, setChat] = useState(false)
  const [mut, setMut] = useState<{ did: string }[] | null>(null)
  const [sent, setSent] = useState<string[]>([])
  const conn = dm.isConnected(me.did)
  const load = async () => {
    try {
      const x = await api<Detail>('clubs/' + id)
      setD(x)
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
    } catch { setErr(t('clubErr')) }
  }
  useEffect(() => { void load() }, [id])
  const run = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setErr(''); setMsg(''); try { await f() } catch (e) { setErr(t(apiErr(e))) } finally { setBusy(false) } }
  if (!d) return <main className="clubs"><a className="cback" href="#/clubs">‹ {t('tabClubs')}</a>{err && <p className="error notice" role="alert">{err}</p>}</main>
  const c = d.club
  const active = c.status === 'active'
  const invite = () => run(async () => {
    const { code } = await api<{ code: string }>(`clubs/${c.id}/invite`, 'POST')
    const url = `${location.origin}/#/c/${code}`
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
    await api(`clubs/${c.id}/succession`, 'POST', { action: 'accept', convoId: g.id }); await load()
  })
  const decline = () => run(async () => { await api(`clubs/${c.id}/succession`, 'POST', { action: 'reject' }); location.hash = '#/clubs' })
  const addProp = (e: FormEvent) => { e.preventDefault(); if (!prop) return; void run(async () => { await api(`clubs/${c.id}/props`, 'POST', { title: prop.title.trim(), day: prop.day || null }); setProp(null); await load() }) }
  const propAct = (pid: string, action: 'go' | 'nogo' | 'delete') => run(async () => { await api(`clubs/${c.id}/props/${pid}`, 'POST', { action }); await load() })
  const toggleOpen = () => run(async () => { await api(`clubs/${c.id}/open`, 'POST', { open: !c.open }); await load() })
  const showMutuals = () => run(async () => { const l = await api<{ did: string }[]>('matches'); const dids = l.map(m => String(m.did)).filter(did => !d.members.some(x => x.did === did)); setMut(dids.map(did => ({ did }))); profilesFor(dids).then(p => setNames(prev => new Map([...prev, ...p]))).catch(() => {}) })
  const inviteMutual = (did: string) => run(async () => { await api(`clubs/${c.id}/invite-to`, 'POST', { did }); setSent(x => [...x, did]); setMsg(t('clubInviteSent')) })
  const report = () => run(async () => { if (!rep) return; await api(`clubs/${c.id}/report`, 'POST', rep.reason === 'otro' ? rep : { reason: rep.reason }); setRep(null); setMsg(t('reported')) })
  return (
    <main className="clubs">
      <a className="cback" href="#/clubs">‹ {t('tabClubs')}</a>
      <div className="chero">
        <span className="cmasc big" aria-hidden="true"><MoodArt id={c.mascot} /></span>
        <div><h1>{c.name}</h1><Tags c={c} /><span className="muted small">{t('clubMembersN', { n: d.members.length })} · {t('clubModBy', { who: who(names, c.mod) })}</span></div>
      </div>
      {c.status === 'suspended' && <p className="error notice" role="status">{t('clubSuspended')}</p>}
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
        <button type="button" className="primary" disabled={busy} onClick={invite}><Icon name="link" />{t('clubInvite')}</button>
        {c.convoId && <button type="button" className="btn bskybtn" aria-haspopup="dialog" onClick={() => setChat(true)}><Icon name="mail" />{t('clubChat')}</button>}
      </div>}
      {chat && c.convoId && <DmSheet did="" name={c.name} group={c.convoId} onClose={() => setChat(false)} />}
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
              <span><b>{who(names, r.did)}</b>{r.invitedBy && <span className="muted small">{t('clubInvitedBy', { who: who(names, r.invitedBy) })}</span>}</span>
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
      {active && <section aria-labelledby="cinvm">
        <div className="chead"><h2 id="cinvm">{t('clubInviteMutual')}</h2>{!mut && <button type="button" className="ghost" disabled={busy} onClick={showMutuals}>{t('clubInviteMutualShow')}</button>}</div>
        {mut && !mut.length && <p className="muted">{t('clubInviteMutualNone')}</p>}
        {mut?.map(m => <div key={m.did} className="creq"><span><b>{who(names, m.did)}</b></span><button type="button" className={sent.includes(m.did) ? 'ghost' : 'primary'} disabled={busy || sent.includes(m.did)} onClick={() => inviteMutual(m.did)}>{sent.includes(m.did) ? t('clubInvited') : t('clubInvite')}</button></div>)}
      </section>}
      <section aria-labelledby="cmem">
        <h2 id="cmem">{t('clubMembers')}</h2>
        <ul className="cmembers">{d.members.map(m => (
          <li key={m.did}><span>{who(names, m.did)}</span>{m.did === c.mod && <span className="cmodtag">{t('clubModerator')}</span>}{d.mod && m.did !== me.did && <button type="button" className="ghost small" disabled={busy} onClick={() => kick(m.did)}>{t('clubKick')}</button>}</li>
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
  const [info, setInfo] = useState<{ name: string; hobby: string; mode: 'presencial' | 'virtual'; city: string | null; mascot: MoodId; inviter: string; full: boolean } | null | undefined>(undefined)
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
        <span className="ctags"><Tags c={info} /><span className="ctag priv">{t('invitePrivate')}</span></span>
      </div>
      <h2>{t('inviteHow')}</h2>
      <ol className="csteps"><li>{t('inviteStep1')}</li><li>{t('inviteStep2')}</li><li>{t('inviteStep3')}</li></ol>
      <p className="muted small">{t('clubNote')}</p>
      {info.full && <p className="cnote warn">{t('clubErrFull')}</p>}
      {me && !me.profile && <p className="cnote warn">{t('inviteNoProfile')}</p>}
      {msg ? <p className="cnote ok" role="status">{msg}</p> : <button type="button" className="primary big" disabled={busy || info.full} onClick={ask}>{me?.profile ? t('inviteGo') : t('inviteLogin')}</button>}
      {err && <p className="error notice" role="alert">{err}</p>}
    </main>
  )
}
