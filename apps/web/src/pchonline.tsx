import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { api, profilesFor, useApp, type Profile, Icon } from './app.tsx'
import type { NetView } from './parchis.tsx'
import { SPRITE_URL, TEAM } from './parchisart.ts'
import { creatureUrl } from './topoart.ts'
import { SEAT_COLORS } from '../../../packages/core/parchis.ts'

const Parchis = lazy(() => import('./parchis.tsx'))
const TopoSection = lazy(() => import('./tponline.tsx').then(m => ({ default: m.TopoSection })))
const NAMES: Record<string, string> = { pipo: 'Pipo', mika: 'Mika', lola: 'Lola' }
const label = (p: Profile | undefined) => p ? (p.name || (p.handle ? '@' + p.handle : '')) : ''

interface Notify { group: boolean; bsky: boolean }
function NotifyOpts({ value, onChange, club }: { value: Notify; onChange: (v: Notify) => void; club: { convoId: string } | null }) {
  const { t } = useApp()
  return <fieldset className="pchnotify"><legend>{t('pchNotifyTitle')}</legend>
    {!!club && <label><input type="checkbox" checked={value.group} onChange={e => onChange({ ...value, group: e.target.checked })} /><span>{t('pchNotifyGroup')}</span></label>}
    <label><input type="checkbox" checked={value.bsky} onChange={e => onChange({ ...value, bsky: e.target.checked })} /><span>{t('pchNotifyBsky')}</span></label>
  </fieldset>
}
function useFeatured() {
  const [club, setClub] = useState<{ convoId: string } | null>(null)
  useEffect(() => { api<{ club: { convoId: string | null } | null; member: boolean }>('clubs/featured').then(r => { if (r.club?.convoId && r.member) setClub({ convoId: r.club.convoId }) }).catch(() => {}) }, [])
  return club
}
async function notifyAll(o: Notify, club: { convoId: string } | null, dids: string[], me: string, textGroup: string, textDm: string) {
  if (!o.group && !o.bsky) return
  try {
    const dm = await import('./dm.ts')
    if (!dm.isConnected(me)) return
    if (o.group && club) await dm.sendTo(club.convoId, textGroup).catch(() => {})
    if (o.bsky) for (const d of dids) await dm.send(d, null, textDm).catch(() => {})
  } catch {}
}

function useNames(dids: (string | null | undefined)[]) {
  const key = [...new Set(dids.filter(Boolean) as string[])].sort().join(',')
  const [map, setMap] = useState<Map<string, Profile>>(new Map())
  useEffect(() => { if (key) profilesFor(key.split(',')).then(setMap).catch(() => {}) }, [key])
  return map
}

export function PchInvite({ start = '', mutuals, onClose }: { start?: string; mutuals: string[]; onClose: () => void }) {
  const { t, me } = useApp()
  const club = useFeatured()
  const [nt, setNt] = useState<Notify>({ group: false, bsky: false })
  const [n, setN] = useState<2 | 3 | 4>(4)
  const [sel, setSel] = useState<string[]>(start ? [start] : [])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const names = useNames(mutuals)
  const order = useMemo(() => [...(start ? [start] : []), ...mutuals.filter(d => d !== start)], [start, mutuals])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  useEffect(() => { if (sel.length > n - 1) setSel(s => s.slice(0, n - 1)) }, [n])
  const toggle = (d: string) => setSel(s => s.includes(d) ? s.filter(x => x !== d) : s.length < n - 1 ? [...s, d] : s)
  const go = async () => {
    if (busy || !sel.length) return
    setBusy(true); setErr('')
    try { const r = await api<{ id: string }>('parchis', 'POST', { n, dids: sel }); const link = `${location.origin}/#/parchis/${r.id}`; await notifyAll(nt, club, sel, me.did, t('pchMsgGroup', { n: sel.length + 1, link }), t('pchMsgDm', { link })); onClose(); location.hash = '#/parchis/' + r.id }
    catch (e) { setErr((e as Error).message === 'pch_limit' ? t('pchErrLimit') : t('clubErr')); setBusy(false) }
  }
  const bots = n - 1 - sel.length
  return createPortal(
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pchi-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet">
        <div className="sheet-body pchinv">
          <div className="chead"><h2 id="pchi-title">{t('pchInviteTitle')}</h2><button type="button" className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>
          <p className="muted small">{t('pchInviteHelp')}</p>
          <div className="pchinv-count" role="radiogroup" aria-label={t('pchPlayers')}>
            <span>{t('pchPlayers')}</span>
            {([2, 3, 4] as const).map(k => <button key={k} type="button" role="radio" aria-checked={n === k} className={n === k ? 'on' : ''} onClick={() => setN(k)}>{k}</button>)}
          </div>
          <ul className="pchinv-list">
            {order.map(d => {
              const on = sel.includes(d), full = !on && sel.length >= n - 1
              return <li key={d}><label className={full ? 'off' : ''}><input type="checkbox" checked={on} disabled={full} onChange={() => toggle(d)} /><span>{label(names.get(d)) || t('someone')}</span></label></li>
            })}
          </ul>
          <p className="pchinv-sum">{t('pchInviteSum', { p: sel.length, b: bots })}</p>
          <NotifyOpts value={nt} onChange={setNt} club={club} />
          {err && <p className="error notice" role="alert">{err}</p>}
          <button type="button" className="primary" disabled={busy || !sel.length} onClick={() => void go()}>{t('pchSend')}</button>
        </div>
      </div>
    </div>, document.body)
}

export function PlaySheet({ onClose }: { onClose: () => void }) {
  const { t, say, me } = useApp()
  const club = useFeatured()
  const [nt, setNt] = useState<Notify>({ group: false, bsky: false })
  const [step, setStep] = useState<'pick' | 'topo' | 'pch'>('pick')
  const [mutuals, setMutuals] = useState<string[] | null>(null)
  const [who, setWho] = useState('')
  const [busy, setBusy] = useState(false)
  const names = useNames(mutuals ?? [])
  useEffect(() => { api<any[]>('matches').then(ms => setMutuals(ms.map(x => String(x.did)))).catch(e => { say(e); setMutuals([]) }) }, [])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && step !== 'pch') { e.stopPropagation(); onClose() } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true) }, [onClose, step])
  const topo = async () => { if (!who || busy) return; setBusy(true); try { const r = await api<{ id: string }>('topo', 'POST', { did: who }); const link = `${location.origin}/#/topo/${r.id}`; await notifyAll(nt, club, [who], me.did, t('tpMsgGroup', { link }), t('tpMsgDm', { link })); onClose(); location.hash = '#/topo/' + r.id } catch (e) { say(e); setBusy(false) } }
  if (step === 'pch' && mutuals) return <PchInvite mutuals={mutuals} onClose={onClose} />
  const none = mutuals !== null && !mutuals.length
  return createPortal(
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="play-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet ch-sheet">
        <div className="sheet-body">
          <div className="chead"><h2 id="play-title">{step === 'topo' ? t('tpTitle') : t('chPick')}</h2><button type="button" className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>
          {mutuals === null && <p className="muted" role="status">{t('loading')}</p>}
          {none && <p className="muted">{t('playNoMutuals')}</p>}
          {step === 'pick' && !!mutuals?.length && <div className="ch-games">
            <button type="button" className="ch-game" onClick={() => setStep('pch')}><img src={SPRITE_URL[0]} alt="" /><b>{t('pchTitle')}</b><small>2–4</small></button>
            <button type="button" className="ch-game" onClick={() => setStep('topo')}><img src={creatureUrl(14)} alt="" /><b>{t('tpTitle')}</b><small>2</small></button>
          </div>}
          {step === 'topo' && !!mutuals?.length && <>
            <p className="muted small">{t('tpChallengeConfirm')}</p>
            <label className="play-pick"><span>{t('playPickOne')}</span>
              <select value={who} onChange={e => setWho(e.target.value)}>
                <option value="">{t('playPickOne')}</option>
                {mutuals.map(d => <option key={d} value={d}>{label(names.get(d)) || t('someone')}</option>)}
              </select>
            </label>
            <NotifyOpts value={nt} onChange={setNt} club={club} />
            <div className="crow"><button type="button" className="ghost" onClick={() => setStep('pick')}>{t('back')}</button><button type="button" className="primary" disabled={busy || !who} onClick={() => void topo()}>{t('tpSend')}</button></div>
          </>}
        </div>
      </div>
    </div>, document.body)
}

interface ListItem { id: string; status: string; n: number; owner: string; mine: string; seat: number; seats: { did: string | null; persona: string | null }[]; turn: string | null; myTurn: boolean; winner: number | null; deadline: number | null; inviteUntil: number; at: number }

function Seats({ seats, n, names, me }: { seats: { did: string | null; persona: string | null; status?: string }[]; n: number; names: Map<string, Profile>; me: string }) {
  const { t } = useApp()
  const cols = SEAT_COLORS[n as 2 | 3 | 4]
  return <ul className="pch-seats">{seats.map((s, i) => {
    const c = cols[i]!
    const who = s.did === me ? t('pchYou') : s.did ? label(names.get(s.did)) || t('someone') : NAMES[s.persona ?? ''] ?? t('pchSeatBot')
    const st = s.status === 'invited' ? t('pchSeatInvited') : s.status === 'late' ? t('pchSeatLate') : s.status === 'declined' || s.status === 'left' ? t('pchSeatDeclined') : !s.did && s.persona ? t('pchSeatBot') : ''
    return <li key={i} style={{ ['--tc' as string]: TEAM[c]![0] }}><img src={SPRITE_URL[c]} alt="" /><span>{who}</span>{st && <small>{st}</small>}</li>
  })}</ul>
}

function List() {
  const { t, me, say } = useApp()
  const [list, setList] = useState<ListItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [play, setPlay] = useState(false)
  const load = () => api<ListItem[]>('parchis').then(setList).catch(e => { say(e); setList([]) })
  const [tpN, setTpN] = useState<number | null>(null)
  useEffect(() => { void load(); api<unknown[]>('topo').then(l => setTpN(l.length)).catch(() => setTpN(0)) }, [])
  const names = useNames((list ?? []).flatMap(g => g.seats.map(s => s.did)))
  const answer = async (id: string, accept: boolean) => { setBusy(true); try { await api(`parchis/${id}/answer`, 'POST', { accept }); if (accept) location.hash = '#/parchis/' + id; else await load() } catch (e) { say(e) } setBusy(false) }
  const inv = list?.filter(g => (g.status === 'invite' && g.mine === 'invited') || (g.status === 'play' && g.mine === 'late')) ?? []
  const turn = list?.filter(g => g.status === 'play' && g.myTurn) ?? []
  const wait = list?.filter(g => (g.status === 'play' && !g.myTurn && g.mine !== 'late') || (g.status === 'invite' && g.mine !== 'invited')) ?? []
  const done = list?.filter(g => g.status === 'over') ?? []
  const row = (g: ListItem, extra?: React.ReactNode) => <li key={g.id} className="pch-row">
    <a href={'#/parchis/' + g.id}><Seats seats={g.seats} n={g.n} names={names} me={me.did} /></a>
    {extra ?? <a className="btn ghost" href={'#/parchis/' + g.id}>{g.status === 'over' ? (g.winner === g.seat ? t('pchWin') : t('pchSeeEnd')) : g.myTurn ? t('pchPlayNow') : t('pchOpen')}</a>}
  </li>
  return (
    <main className="pchpage">
      <h1>{t('gamesMutual')}</h1>
      <p className="pch-solo"><button type="button" className="primary" onClick={() => setPlay(true)}>{t('btnMutuals')}</button><a className="btn glassbtn" href="#/" onClick={() => { try { localStorage.setItem('gameTab', 'parchis') } catch {} }}>{t('btnMachines')}</a><a className="btn glassbtn" href="#/">{t('btnBackGames')}</a></p>
      {list === null && <p className="muted" role="status">{t('loading')}</p>}
      {list && !list.length && tpN === 0 && <p className="muted">{t('pchNone')}</p>}
      {!!list?.length && <h2 className="pch-h">{t('pchTitle')}</h2>}
      {!!inv.length && <section><h2>{t('pchInvites')}</h2><ul>{inv.map(g => row(g, <div className="crow"><button type="button" className="ghost" disabled={busy} onClick={() => void answer(g.id, false)}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => void answer(g.id, true)}>{t('clubAccept')}</button></div>))}</ul></section>}
      {!!turn.length && <section><h2>{t('pchYourTurn')}</h2><ul>{turn.map(g => row(g))}</ul></section>}
      {!!wait.length && <section><h2>{t('pchOngoing')}</h2><ul>{wait.map(g => row(g))}</ul></section>}
      {!!done.length && <section><h2>{t('pchFinished')}</h2><ul>{done.map(g => row(g))}</ul></section>}
      <Suspense fallback={null}><TopoSection /></Suspense>
      {play && <PlaySheet onClose={() => { setPlay(false); void load() }} />}
    </main>
  )
}

function Game({ id }: { id: string }) {
  const { t, me, say } = useApp()
  const [v, setV] = useState<NetView | null>(null)
  const [gone, setGone] = useState(false)
  const [busy, setBusy] = useState(false)
  const load = () => api<NetView>('parchis/' + id).then(setV).catch(() => setGone(true))
  useEffect(() => { void load() }, [id])
  useEffect(() => {
    if (!v || v.status !== 'invite') return
    const h = setInterval(() => { if (!document.hidden) void load() }, 8000)
    return () => clearInterval(h)
  }, [v?.status])
  const names = useNames(v?.seats.map(s => s.did) ?? [])
  const nameList = useMemo(() => (v?.seats ?? []).map(s => s.did ? label(names.get(s.did)) : ''), [v, names])
  const act = async (path: string, body?: unknown) => { setBusy(true); try { await api(`parchis/${id}/${path}`, 'POST', body); await load() } catch (e) { say(e) } setBusy(false) }
  const leave = async (sure = false) => { if (!sure && !confirm(t(v?.status === 'invite' && v.owner === me.did ? 'pchCancelConfirm' : 'pchLeaveConfirm'))) return; setBusy(true); try { await api(`parchis/${id}/leave`, 'POST'); location.hash = '#/parchis' } catch (e) { say(e); setBusy(false) } }
  if (gone) return <main className="pchpage"><p className="muted">{t('pchGone')}</p><a className="btn ghost" href="#/parchis">{t('pchGames')}</a></main>
  if (!v) return <main className="pchpage"><p className="muted" role="status">{t('loading')}</p></main>
  const mineSeat = v.seats.find(s => s.did === me.did)
  return (
    <main className="pchpage">
      <p className="pch-back"><a href="#/parchis">{t('pchGames')}</a></p>
      {v.status === 'invite' && <section className="panel pch-wait">
        <h1>{t('pchTitle')}</h1>
        <Seats seats={v.seats} n={v.n} names={names} me={me.did} />
        <p className="muted small">{t('pchWaitingAnswers')} {t('pchLateNote')}</p>
        <div className="crow">
          {mineSeat?.status === 'invited' && <><button type="button" className="ghost" disabled={busy} onClick={() => void act('answer', { accept: false })}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => void act('answer', { accept: true })}>{t('clubAccept')}</button></>}
          {v.owner === me.did && <button type="button" className="primary" disabled={busy} onClick={() => { if (!v.seats.some(s => s.status === 'invited') || confirm(t('pchStartConfirm'))) void act('start') }}>{t('pchStartNow')}</button>}
          {v.owner === me.did && <button type="button" className="ghost" disabled={busy} onClick={() => void leave()}>{t('pchCancel')}</button>}
        </div>
      </section>}
      {v.status === 'play' && mineSeat?.status === 'late' && <section className="panel pch-wait">
        <h1>{t('pchTitle')}</h1>
        <Seats seats={v.seats} n={v.n} names={names} me={me.did} />
        <p className="muted small">{t('pchLateNote')}</p>
        <div className="crow"><button type="button" className="ghost" disabled={busy} onClick={() => void act('answer', { accept: false })}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => void act('answer', { accept: true })}>{t('clubAccept')}</button></div>
      </section>}
      {v.status !== 'invite' && v.me >= 0 && <>
        <Suspense fallback={<p className="muted" role="status">{t('loading')}</p>}><Parchis key={v.id} net={{ view: v, names: nameList, onLeave: () => { location.hash = '#/parchis' }, onQuit: () => void leave(true) }} /></Suspense>
        {v.status === 'play' && <p className="pch-leave"><button type="button" className="ghost" disabled={busy} onClick={() => void leave()}>{t('pchLeave')}</button></p>}
      </>}
    </main>
  )
}

export default function ParchisPage({ id }: { id: string }) {
  return id ? <Game id={id} /> : <List />
}
